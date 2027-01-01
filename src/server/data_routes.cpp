#include <httplib.h>

#include <array>
#include <format>
#include <nlohmann/json.hpp>

#include "activitywatch/history.h"
#include "core/clock.h"
#include "server/blocks.h"
#include "server/export.h"
#include "server/requests.h"
#include "server/routes.h"

namespace server {
namespace {

using httplib::Request;
using httplib::Response;

constexpr std::chrono::days kImportedDays{30};

/// Gives a file that the browser saves instead of showing.
void send_file(Response& response, const char* extension, const char* type,
               const std::string& content) {
    const auto today = std::chrono::floor<std::chrono::days>(
        std::chrono::current_zone()->to_local(core::current_time()));
    response.set_header(
        "Content-Disposition",
        std::format("attachment; filename=\"timewindow-{:%F}.{}\"", today, extension));
    response.set_header("Cache-Control", "no-store");
    response.set_content(content, type);
}

/// Returns what separates the columns of a CSV file in the language of Windows.
char read_list_separator() {
    std::array<wchar_t, 4> text{};
    const int length = GetLocaleInfoEx(LOCALE_NAME_USER_DEFAULT, LOCALE_SLIST, text.data(),
                                       static_cast<int>(text.size()));
    return length > 0 && text.front() == L';' ? ';' : ',';
}

activitywatch::History read_activitywatch(const core::TimeRange& range, int port) {
    try {
        return activitywatch::read_history(range, port);
    } catch (const activitywatch::ReadError& error) {
        throw RequestError(httplib::StatusCode::BadGateway_502, error.what());
    }
}

/// Copies what ActivityWatch recorded before our first entry.
/// @return How many window entries were added.
std::size_t import_activitywatch(db::Entries& entries, const core::Controls& controls,
                                 core::Recorder& recorder, int port) {
    const core::TimePoint now = core::current_time();
    const core::TimeRange range{.start = now - kImportedDays,
                                .end = entries.first_entry().value_or(now)};
    if (range.start >= range.end) {
        return 0;
    }
    activitywatch::History history = read_activitywatch(range, port);
    std::erase_if(history.windows,
                  [&](const core::WindowEntry& entry) { return controls.hides(entry.window); });
    recorder.change_history([&] { entries.add_history(history.windows, history.afk); });
    return history.windows.size();
}

void give_backups(const db::Backups& backups, Response& response) {
    reply(response, {{"names", backups.names()}, {"problem", backups.problem()}});
}

void add_export_routes(httplib::Server& http, const db::Database& database) {
    http.Get("/api/export/csv", [&](const Request&, Response& response) {
        send_file(response, "csv", "text/csv",
                  to_csv(read_blocks(database, core::kAllTime), database.categories().all(),
                         *std::chrono::current_zone(), read_list_separator()));
    });
    http.Get("/api/export/json", [&](const Request&, Response& response) {
        send_file(response, "json", "application/json",
                  to_json_file(read_blocks(database, core::kAllTime), database.categories().all()));
    });
}

void restore(const std::string& name, db::Database& database, db::Backups& backups,
             core::Controls& controls, core::Recorder& recorder) {
    bool found = false;
    recorder.change_history([&] {
        found = backups.restore(name);
        const db::Settings& settings = database.settings();
        controls.load(settings.excluded_apps(), settings.counts_videos(), settings.title_filters());
    });
    if (!found) {
        throw RequestError(httplib::StatusCode::NotFound_404, "This backup is gone.");
    }
}

}

void add_data_routes(httplib::Server& http, db::Database& database, db::Backups& backups,
                     core::Controls& controls, core::Recorder& recorder, int activitywatch_port) {
    add_export_routes(http, database);
    http.Post("/api/import-activitywatch", [&database, &controls, &recorder, activitywatch_port](
                                               const Request&, Response& response) {
        reply(response, {{"imported", import_activitywatch(database.entries(), controls, recorder,
                                                           activitywatch_port)}});
    });
    http.Get("/api/backups",
             [&](const Request&, Response& response) { give_backups(backups, response); });
    http.Post("/api/backups/:name/restore", [&](const Request& request, Response& response) {
        restore(request.path_params.at("name"), database, backups, controls, recorder);
        give_backups(backups, response);
    });
}

}
