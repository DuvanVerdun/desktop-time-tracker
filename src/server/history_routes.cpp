#include <httplib.h>

#include <nlohmann/json.hpp>
#include <ranges>

#include "core/search.h"
#include "core/totals.h"
#include "server/blocks.h"
#include "server/json.h"
#include "server/requests.h"
#include "server/routes.h"

namespace server {
namespace {

using httplib::Request;
using httplib::Response;
using nlohmann::json;

constexpr int kResultsShown = 50;
constexpr int kTitlesShown = 10;

json write_totals(const std::vector<core::Block>& blocks) {
    const std::vector<core::TitleTotal> titles = core::total_per_title(blocks);
    return {{"places", to_json_list(core::total_per_place(blocks))},
            {"titles", to_json_list(std::views::take(titles, kTitlesShown))},
            {"categories", to_json_list(core::total_per_category(blocks))}};
}

/// Gives the active time of a range, or null if tracking had not started when it began.
json write_active_time(const db::Database& database, const core::TimeRange& range) {
    const auto first = database.entries().first_entry();
    if (!first || *first > range.start) {
        return {{"total", nullptr}};
    }
    return {{"total", core::total_active(read_blocks(database, range)).count()}};
}

json write_results(const db::Database& database, const Request& request) {
    const std::vector<core::TimePoint> moments = read_times(request, "since");
    const db::Entries& entries = database.entries();
    const core::Found found =
        core::search(request.get_param_value("words"), entries.windows(core::kAllTime),
                     entries.afk(core::kAllTime), database.edits().away_labels(core::kAllTime),
                     core::Categorizer(database.categories().all()));
    json totals = json::array();
    for (const core::TimePoint since : moments) {
        totals.push_back(core::total_since(since, found.stretches).count());
    }
    return {{"results", to_json_list(std::views::take(found.results, kResultsShown))},
            {"found", found.results.size()},
            {"totals", std::move(totals)}};
}

}

void add_history_routes(httplib::Server& http, const db::Database& database) {
    http.Get("/api/timeline", [&](const Request& request, Response& response) {
        reply(response, {{"blocks", to_json_list(read_blocks(database, read_range(request)))}});
    });
    http.Get("/api/totals", [&](const Request& request, Response& response) {
        reply(response, write_totals(read_blocks(database, read_range(request))));
    });
    http.Get("/api/active-time", [&](const Request& request, Response& response) {
        reply(response, write_active_time(database, read_range(request)));
    });
    http.Get("/api/search", [&](const Request& request, Response& response) {
        reply(response, write_results(database, request));
    });
}

}
