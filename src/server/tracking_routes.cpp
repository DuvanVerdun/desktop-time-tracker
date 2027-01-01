#include <httplib.h>

#include <functional>
#include <nlohmann/json.hpp>

#include "core/clock.h"
#include "core/text.h"
#include "server/requests.h"
#include "server/routes.h"

namespace server {
namespace {

using httplib::Request;
using httplib::Response;
using nlohmann::json;

using GiveStatus = std::function<void(Response&)>;

void add_switch(httplib::Server& http, const char* path, std::string name, GiveStatus give_status,
                std::function<void(bool)> change) {
    http.Put(path, [name = std::move(name), give_status = std::move(give_status),
                    change = std::move(change)](const Request& request, Response& response) {
        change(read_body(request, "Send {\"" + name + "\": true} or false.",
                         [&](const json& body) { return body.at(name).get<bool>(); }));
        give_status(response);
    });
}

std::vector<std::string> read_words(const json& body) {
    std::vector<std::string> words;
    for (const json& word : body.at("titleFilters")) {
        words.push_back(trim(word.get<std::string>()));
    }
    std::erase(words, "");
    return words;
}

struct PageReport {
    std::string profile;
    std::optional<core::Page> page;
};

PageReport read_page(const json& body) {
    PageReport report{.profile = body.at("profile").get<std::string>(), .page = std::nullopt};
    if (const json& page = body.at("page"); !page.is_null()) {
        report.page = {.title = page.at("title").get<std::string>(),
                       .address = page.at("address").get<std::string>()};
    }
    return report;
}

}

void add_tracking_routes(httplib::Server& http, db::Settings& settings, core::Controls& controls,
                         core::BrowserPages& pages, const std::filesystem::path& add_on_folder) {
    const GiveStatus give_status = [&controls, &pages,
                                    folder = core::to_utf8(add_on_folder)](Response& response) {
        reply(response, {{"paused", controls.paused()},
                         {"countVideos", controls.counts_videos()},
                         {"excludedApps", controls.excluded_apps()},
                         {"titleFilters", controls.title_filters()},
                         {"addOnConnected", pages.connected(core::current_time())},
                         {"addOnFolder", folder}});
    };
    http.Get("/api/status",
             [give_status](const Request&, Response& response) { give_status(response); });
    add_switch(http, "/api/paused", "paused", give_status,
               [&controls](bool paused) { controls.set_paused(paused); });
    add_switch(http, "/api/count-videos", "countVideos", give_status,
               [&settings, &controls](bool counts) {
                   settings.set_counts_videos(counts);
                   controls.set_counts_videos(counts);
               });
    http.Put("/api/title-filters", [&settings, &controls, give_status](const Request& request,
                                                                       Response& response) {
        const auto words = read_body(request, R"(Send {"titleFilters": ["word"]}.)", read_words);
        settings.set_title_filters(words);
        controls.set_title_filters(words);
        give_status(response);
    });
    http.Put("/api/excluded-apps/:app",
             [&settings, &controls, give_status](const Request& request, Response& response) {
                 const std::string& app = request.path_params.at("app");
                 settings.exclude_app(app);
                 controls.exclude_app(app);
                 give_status(response);
             });
    http.Delete("/api/excluded-apps/:app",
                [&settings, &controls, give_status](const Request& request, Response& response) {
                    const std::string& app = request.path_params.at("app");
                    settings.include_app(app);
                    controls.include_app(app);
                    give_status(response);
                });
    http.Put(kPagePath, [&pages](const Request& request, Response& response) {
        PageReport report = read_body(
            request, "Send a profile, and a page with a title and an address, or null.", read_page);
        pages.report(report.profile, std::move(report.page), core::current_time());
        reply(response, json::object());
    });
}

}
