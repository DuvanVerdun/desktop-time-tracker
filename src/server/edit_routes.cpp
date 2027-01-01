#include <httplib.h>

#include <nlohmann/json.hpp>

#include "server/json.h"
#include "server/requests.h"
#include "server/routes.h"

namespace server {
namespace {

using httplib::Request;
using httplib::Response;
using nlohmann::json;

std::vector<core::CategoryChoice> read_choices(const json& body) {
    std::vector<core::CategoryChoice> choices;
    for (const json& choice : body.at("choices")) {
        const json& category = choice.at("category");
        choices.push_back({.entry = choice.at("entry").get<core::EntryId>(),
                           .category = category.is_null()
                                           ? std::nullopt
                                           : std::optional(category.get<core::CategoryId>())});
    }
    return choices;
}

}

void add_edit_routes(httplib::Server& http, db::Database& database, db::Backups& backups,
                     core::Recorder& recorder) {
    http.Put("/api/entry-categories", [&](const Request& request, Response& response) {
        const auto choices = read_body(
            request, "Send choices, each with an entry and a category or null.", read_choices);
        reply(response, {{"previous", to_json_list(database.edits().choose_categories(choices))}});
    });
    http.Put("/api/away-label", [&](const Request& request, Response& response) {
        database.edits().set_away_label(
            {.range = read_range(request), .text = read_text(request, "label")});
        reply(response, json::object());
    });
    http.Delete("/api/entries", [&](const Request& request, Response& response) {
        const core::TimeRange range = read_range(request);
        recorder.change_history([&] { database.edits().delete_range(range); });
        backups.delete_range(range);
        reply(response, json::object());
    });
}

}
