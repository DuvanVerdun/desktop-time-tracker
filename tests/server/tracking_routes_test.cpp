#include "server/server_fixture.h"

namespace server {
namespace {

using nlohmann::json;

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
    EXPECT_FALSE(database.settings().counts_videos());
}

TEST_F(ServerTest, ChangesAndSavesExcludedApps) {
    client.Put("/api/excluded-apps/my%20app.exe", "", "application/json");
    EXPECT_TRUE(controls.hides({.app = "my app.exe"}));
    EXPECT_EQ(database.settings().excluded_apps(), std::vector<std::string>{"my app.exe"});

    client.Delete("/api/excluded-apps/my%20app.exe");
    EXPECT_FALSE(controls.hides({.app = "my app.exe"}));
    EXPECT_TRUE(database.settings().excluded_apps().empty());
}

TEST_F(ServerTest, ChangesAndSavesTitleFilters) {
    client.Put("/api/title-filters", R"({"titleFilters": [" bank ", "", "a"]})",
               "application/json");

    const std::vector<std::string> words{"a", "bank"};
    EXPECT_EQ(controls.title_filters(), words);
    EXPECT_EQ(database.settings().title_filters(), words);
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

}
}
