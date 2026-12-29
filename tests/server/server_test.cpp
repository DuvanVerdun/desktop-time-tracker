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
    Server server{database, controls, "no-page-here", 0};
    httplib::Client client{"127.0.0.1", server.port()};
};

TEST_F(ServerTest, GivesTheTimeline) {
    database.add_window({.range = range(0, 100), .window = {.app = "editor.exe", .title = "ñ"}});
    database.add_afk(range(60, 80));
    database.add_watching(range(55, 60));

    const auto result = client.Get("/api/timeline?from=50&to=70");

    EXPECT_EQ(status_of(result), 200);
    EXPECT_EQ(body_of(result), json::parse(R"({"blocks": [
        {"start": 50, "end": 55, "window": {"app": "editor.exe", "title": "ñ"}, "watching": false},
        {"start": 55, "end": 60, "window": {"app": "editor.exe", "title": "ñ"}, "watching": true},
        {"start": 60, "end": 70, "window": null, "watching": false}
    ]})"));
}

TEST_F(ServerTest, RefusesTimesItCannotRead) {
    for (const std::string query :
         {"", "?from=1", "?from=a&to=b", "?from=5&to=5", "?from=1x&to=9"}) {
        EXPECT_EQ(status_of(client.Get("/api/timeline" + query)), 400) << query;
    }
}

TEST_F(ServerTest, PausesAndResumes) {
    EXPECT_EQ(
        body_of(client.Put("/api/paused", R"({"paused": true})", "application/json")),
        json::parse(R"({"paused": true, "countVideos": true, "excludedApps": ["secret.exe"]})"));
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
    EXPECT_TRUE(controls.excludes("my app.exe"));
    EXPECT_EQ(database.excluded_apps(), std::vector<std::string>{"my app.exe"});

    client.Delete("/api/excluded-apps/my%20app.exe");
    EXPECT_FALSE(controls.excludes("my app.exe"));
    EXPECT_TRUE(database.excluded_apps().empty());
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
    EXPECT_THROW(const Server second(database, controls, "", server.port()), std::runtime_error);
}

}
}
