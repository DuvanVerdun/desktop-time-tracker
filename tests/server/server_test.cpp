#include "server/server.h"

#include <gtest/gtest.h>
#include <httplib.h>

#include <filesystem>
#include <nlohmann/json.hpp>
#include <string>

namespace server {
namespace {

using nlohmann::json;

core::TimeRange range(int start, int end) {
    return {.start = core::TimePoint{std::chrono::milliseconds{start}},
            .end = core::TimePoint{std::chrono::milliseconds{end}}};
}

class ServerTest : public testing::Test {
  protected:
    static json body_of(const httplib::Result& result) {
        return result ? json::parse(result->body) : json{};
    }

    static int status_of(const httplib::Result& result) { return result ? result->status : 0; }

    db::Database database{":memory:"};
    core::Controls controls{{"secret.exe"}};
    core::Recorder recorder{database, controls};
    core::BrowserPages pages;
    Server server{database, controls, recorder, pages, "app/no-page-here", 0};
    httplib::Client client{"127.0.0.1", server.port()};
};

TEST_F(ServerTest, GivesTheTimeline) {
    database.add_window({.range = range(0, 100), .window = {.app = "editor.exe", .title = "ñ"}});
    database.add_afk(range(60, 80));
    database.add_watching(range(55, 60));

    const auto result = client.Get("/api/timeline?from=50&to=70");

    EXPECT_EQ(status_of(result), 200);
    EXPECT_EQ(body_of(result), json::parse(R"({"blocks": [
        {"start": 50, "end": 55, "watching": false,
         "window": {"app": "editor.exe", "name": "Editor", "title": "ñ",
                    "address": "", "website": ""}},
        {"start": 55, "end": 60, "watching": true,
         "window": {"app": "editor.exe", "name": "Editor", "title": "ñ",
                    "address": "", "website": ""}},
        {"start": 60, "end": 70, "window": null, "watching": false}
    ]})"));
}

TEST_F(ServerTest, GivesTheTotalsWithoutTimeAway) {
    database.add_window({.range = range(0, 100), .window = {.app = "code.exe", .title = "a"}});
    database.add_window({.range = range(100, 300), .window = {.app = "b.exe", .title = ""}});
    database.add_afk(range(60, 100));

    EXPECT_EQ(body_of(client.Get("/api/totals?from=0&to=200")), json::parse(R"({"places": [
        {"app": "b.exe", "name": "B", "website": "", "total": 100},
        {"app": "code.exe", "name": "VS Code", "website": "", "total": 60}
    ]})"));
    EXPECT_EQ(status_of(client.Get("/api/totals?from=2&to=1")), 400);
}

TEST_F(ServerTest, SaysWhenActivityWatchIsNotRunning) {
    httplib::Server unused;
    const int free_port = unused.bind_to_any_port("127.0.0.1");
    unused.stop();
    const Server other(database, controls, recorder, pages, "", 0, free_port);
    httplib::Client other_client("127.0.0.1", other.port());

    const auto result = other_client.Post("/api/import-activitywatch");

    EXPECT_EQ(status_of(result), 502);
    EXPECT_EQ(body_of(result).at("error"), "ActivityWatch isn't running. Open it and try again.");
}

TEST_F(ServerTest, RefusesTimesItCannotRead) {
    for (const std::string query :
         {"", "?from=1", "?from=a&to=b", "?from=5&to=5", "?from=1x&to=9"}) {
        EXPECT_EQ(status_of(client.Get("/api/timeline" + query)), 400) << query;
    }
}

TEST_F(ServerTest, PausesAndResumes) {
    EXPECT_EQ(body_of(client.Put("/api/paused", R"({"paused": true})", "application/json")),
              json::parse(R"({"paused": true, "countVideos": true, "excludedApps": ["secret.exe"],
                  "titleFilters": [], "addOnConnected": false, "addOnFolder": "app\\extension"})"));
    EXPECT_TRUE(controls.paused());

    client.Put("/api/paused", R"({"paused": false})", "application/json");
    EXPECT_FALSE(controls.paused());
    EXPECT_EQ(status_of(client.Put("/api/paused", "nonsense", "application/json")), 400);
}

TEST_F(ServerTest, ChangesAndSavesWhetherVideosCount) {
    client.Put("/api/count-videos", R"({"countVideos": false})", "application/json");

    EXPECT_FALSE(controls.counts_videos());
    EXPECT_FALSE(database.counts_videos());
}

TEST_F(ServerTest, ChangesAndSavesExcludedApps) {
    client.Put("/api/excluded-apps/my%20app.exe", "", "application/json");
    EXPECT_TRUE(controls.hides({.app = "my app.exe"}));
    EXPECT_EQ(database.excluded_apps(), std::vector<std::string>{"my app.exe"});

    client.Delete("/api/excluded-apps/my%20app.exe");
    EXPECT_FALSE(controls.hides({.app = "my app.exe"}));
    EXPECT_TRUE(database.excluded_apps().empty());
}

TEST_F(ServerTest, ChangesAndSavesTitleFilters) {
    client.Put("/api/title-filters", R"({"titleFilters": [" bank ", "", "a"]})",
               "application/json");

    const std::vector<std::string> words{"a", "bank"};
    EXPECT_EQ(controls.title_filters(), words);
    EXPECT_EQ(database.title_filters(), words);
    for (const std::string body : {"nonsense", "{}", R"({"titleFilters": [1]})"}) {
        EXPECT_EQ(status_of(client.Put("/api/title-filters", body, "application/json")), 400);
    }
    EXPECT_EQ(controls.title_filters(), words);
}

TEST_F(ServerTest, LetsTheAddOnReportPagesAndNothingElse) {
    const httplib::Headers add_on{
        {"Origin", "chrome-extension://pnbkchppbgkiacphmjdjdpjahlchjhaf"}};
    const std::string body =
        R"({"profile": "work", "page": {"title": "News", "address": "https://news.com/a?b"}})";
    EXPECT_EQ(status_of(client.Put("/api/page", add_on, body, "application/json")), 200);

    const auto now =
        std::chrono::floor<std::chrono::milliseconds>(std::chrono::system_clock::now());
    core::Sample sample{.at = now, .window = core::Window{.app = "chrome.exe"}};
    pages.complete(sample);
    EXPECT_EQ(sample.window.value_or(core::Window{}).address, "https://news.com/a");

    EXPECT_EQ(status_of(client.Put("/api/page", add_on, "{}", "application/json")), 400);
    EXPECT_EQ(status_of(client.Get("/api/status", add_on)), 403);
    const httplib::Headers other{{"Origin", "chrome-extension://abcdefghijklmnop"}};
    EXPECT_EQ(status_of(client.Put("/api/page", other, body, "application/json")), 403);
}

TEST_F(ServerTest, RefusesOtherWebsites) {
    const std::string own = "localhost:" + std::to_string(server.port());
    EXPECT_EQ(status_of(client.Get("/api/status",
                                   httplib::Headers{{"Host", own}, {"Origin", "http://" + own}})),
              200);
    EXPECT_EQ(
        status_of(client.Get("/api/status", httplib::Headers{{"Origin", "https://example.com"}})),
        403);
    EXPECT_EQ(status_of(client.Get("/api/status", httplib::Headers{{"Host", "example.com"}})), 403);
}

TEST_F(ServerTest, ReportsAPortThatIsTaken) {
    EXPECT_THROW(const Server second(database, controls, recorder, pages, "", server.port()),
                 std::runtime_error);
}

}
}
