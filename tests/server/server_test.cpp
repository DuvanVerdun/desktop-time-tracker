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
    void SetUp() override { std::filesystem::remove_all(backup_folder); }
    void TearDown() override { std::filesystem::remove_all(backup_folder); }

    std::filesystem::path backup_folder =
        std::filesystem::temp_directory_path() / "tracker server backups" /
        testing::UnitTest::GetInstance()->current_test_info()->name();
    db::Backups backups{database, backup_folder};
    core::Controls controls{{"secret.exe"}};
    core::Recorder recorder{database.entries(), controls};
    core::BrowserPages pages;
    Server server{database, backups, controls, recorder, pages, "app/no-page-here", 0};
    httplib::Client client{"127.0.0.1", server.port()};
};

TEST_F(ServerTest, GivesTheTimeline) {
    database.entries().add_window(
        {.range = range(0, 100), .window = {.app = "editor.exe", .title = "ñ"}});
    database.entries().add_afk(range(60, 80));
    database.entries().add_watching(range(55, 60));

    const auto result = client.Get("/api/timeline?from=50&to=70");

    EXPECT_EQ(status_of(result), 200);
    EXPECT_EQ(body_of(result), json::parse(R"({"blocks": [
        {"start": 50, "end": 55, "watching": false, "category": 0, "categoryChosen": false, "entry": 1, "label": "",
         "window": {"app": "editor.exe", "name": "Editor", "title": "ñ",
                    "address": "", "website": ""}},
        {"start": 55, "end": 60, "watching": true, "category": 0, "categoryChosen": false, "entry": 1, "label": "",
         "window": {"app": "editor.exe", "name": "Editor", "title": "ñ",
                    "address": "", "website": ""}},
        {"start": 60, "end": 70, "window": null, "watching": false, "category": 0,
         "categoryChosen": false, "entry": 0, "label": ""}
    ]})"));
}

TEST_F(ServerTest, GivesTheTotalsWithoutTimeAway) {
    database.entries().add_window(
        {.range = range(0, 100), .window = {.app = "code.exe", .title = "a"}});
    database.entries().add_window(
        {.range = range(100, 300), .window = {.app = "b.exe", .title = ""}});
    database.entries().add_afk(range(60, 100));

    EXPECT_EQ(body_of(client.Get("/api/totals?from=0&to=200")), json::parse(R"({"places": [
        {"app": "b.exe", "name": "B", "website": "", "category": 0, "total": 100},
        {"app": "code.exe", "name": "VS Code", "website": "", "category": 1, "total": 60}
    ], "titles": [
        {"app": "code.exe", "name": "VS Code", "website": "", "category": 1, "total": 60, "title": "a"}
    ], "categories": [{"id": 0, "total": 100}, {"id": 1, "total": 60}]})"));
    EXPECT_EQ(status_of(client.Get("/api/totals?from=2&to=1")), 400);
}

TEST_F(ServerTest, GivesTheActiveTimeSinceTrackingStarted) {
    EXPECT_EQ(body_of(client.Get("/api/active-time?from=0&to=50")).at("total"), nullptr);
    database.entries().add_window(
        {.range = range(10, 100), .window = {.app = "a.exe", .title = ""}});
    database.entries().add_afk(range(30, 40));

    EXPECT_EQ(body_of(client.Get("/api/active-time?from=0&to=50")).at("total"), nullptr);
    EXPECT_EQ(body_of(client.Get("/api/active-time?from=10&to=50")).at("total"), 30);
    EXPECT_EQ(status_of(client.Get("/api/active-time?from=10")), 400);
}

TEST_F(ServerTest, SaysWhenActivityWatchIsNotRunning) {
    httplib::Server unused;
    const int free_port = unused.bind_to_any_port("127.0.0.1");
    unused.stop();
    const Server other(database, backups, controls, recorder, pages, "", 0, free_port);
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

TEST_F(ServerTest, ChangesCategories) {
    const auto send = [&](const char* path, const char* body) {
        return client.Post(path, body, "application/json");
    };
    const json added = body_of(send("/api/categories", R"({"name": " Sport "})")).at("categories");
    ASSERT_EQ(added.size(), 6);
    EXPECT_EQ(added.back().at("name"), "Sport");
    const std::string path = "/api/categories/" + added.back().at("id").dump();
    const std::string rules = path + "/rules";

    EXPECT_EQ(status_of(send("/api/categories", R"({"name": "SPORT"})")), 409);
    EXPECT_EQ(status_of(send("/api/categories", R"({"name": "other"})")), 409);
    EXPECT_EQ(status_of(send("/api/categories", R"({"name": " "})")), 400);
    EXPECT_EQ(status_of(client.Put(path, R"({"name": "sport"})", "application/json")), 200);

    send(rules.c_str(), R"({"value": "https://www.Goal.com/a?b"})");
    const json changed = database.categories().all().back().rules.at(0).value;
    EXPECT_EQ(changed, "goal.com");
    for (const char* body : {"{}", R"({"value": " "})"}) {
        EXPECT_EQ(status_of(send(rules.c_str(), body)), 400) << body;
    }

    const std::string rule = std::to_string(database.categories().all().back().rules.at(0).id);
    client.Delete("/api/category-rules/" + rule);
    EXPECT_TRUE(database.categories().all().back().rules.empty());
    client.Delete(path);
    EXPECT_EQ(database.categories().all().size(), 5);
}

TEST_F(ServerTest, RefusesCategoriesThatDoNotExist) {
    const std::string name = R"({"name": "Sport"})";
    const std::string rule = R"({"value": "goal.com"})";
    for (const std::string id : {"0", "x", "1x"}) {
        const std::string path = "/api/categories/" + id;
        EXPECT_EQ(status_of(client.Put(path, name, "application/json")), 400) << id;
        EXPECT_EQ(status_of(client.Post(path + "/rules", rule, "application/json")), 400) << id;
        EXPECT_EQ(status_of(client.Delete(path)), 400) << id;
    }
    EXPECT_EQ(database.categories().all().size(), 5);
}

TEST_F(ServerTest, ChoosesTheCategoryOfAnEntry) {
    database.entries().add_window(
        {.range = range(0, 100), .window = {.app = "code.exe", .title = ""}});
    const auto put = [&](const char* body) {
        return client.Put("/api/entry-categories", body, "application/json");
    };

    EXPECT_EQ(body_of(put(R"({"choices": [{"entry": 1, "category": 4}]})")),
              json::parse(R"({"previous": [{"entry": 1, "category": null}]})"));

    const json block = body_of(client.Get("/api/timeline?from=0&to=50")).at("blocks").at(0);
    EXPECT_EQ(block.at("category"), 4);
    EXPECT_EQ(block.at("categoryChosen"), true);
    EXPECT_EQ(status_of(put(R"({"choices": [{"entry": 1}]})")), 400);
}

TEST_F(ServerTest, LabelsTimeAway) {
    database.entries().add_afk(range(0, 100));
    const std::string path = "/api/away-label?from=0&to=100";
    client.Put(path, R"({"label": " Lunch "})", "application/json");
    EXPECT_EQ(body_of(client.Get("/api/timeline?from=0&to=50")).at("blocks").at(0).at("label"),
              "Lunch");

    EXPECT_EQ(status_of(client.Put(path, "nonsense", "application/json")), 400);
    EXPECT_EQ(database.edits().away_labels(range(0, 100)).size(), 1);
    client.Put(path, R"({"label": ""})", "application/json");
    EXPECT_TRUE(database.edits().away_labels(range(0, 100)).empty());
}

TEST_F(ServerTest, DeletesARange) {
    database.entries().add_window(
        {.range = range(0, 100), .window = {.app = "a.exe", .title = ""}});
    EXPECT_EQ(status_of(client.Delete("/api/entries")), 400);
    EXPECT_EQ(status_of(client.Delete("/api/entries?from=10&to=200")), 200);
    ASSERT_EQ(database.entries().windows(range(0, 500)).size(), 1);
    EXPECT_EQ(database.entries().windows(range(0, 500)).at(0).range, range(0, 10));
}

TEST_F(ServerTest, Searches) {
    database.entries().add_window(
        {.range = range(0, 100), .window = {.app = "a.exe", .title = "My notes"}});
    const json found = body_of(client.Get("/api/search?words=NOTES%20my&since=60&since=0"));
    EXPECT_EQ(found.at("found"), 1);
    EXPECT_EQ(found.at("totals"), (json{40, 100}));
    EXPECT_EQ(status_of(client.Get("/api/search?words=a&since=x")), 400);
    EXPECT_EQ(found.at("results").at(0).at("window").at("title"), "My notes");
    EXPECT_EQ(found.at("results").at(0).at("total"), 100);
    EXPECT_EQ(body_of(client.Get("/api/search")).at("found"), 0);
}

TEST_F(ServerTest, RestoresABackupWithItsSettings) {
    database.settings().exclude_app("private.exe");
    backups.save_daily(range(0, 1).start + std::chrono::days{2});
    const json before = body_of(client.Get("/api/backups"));
    EXPECT_EQ(before.at("problem"), "");
    ASSERT_EQ(before.at("names").size(), 1);
    database.entries().add_afk(range(0, 100));

    const std::string name = before.at("names").at(0);
    EXPECT_EQ(status_of(client.Post("/api/backups/" + name + "/restore")), 200);
    EXPECT_TRUE(database.entries().afk(range(0, 100)).empty());
    EXPECT_EQ(controls.excluded_apps(), std::vector<std::string>{"private.exe"});
    EXPECT_EQ(status_of(client.Post("/api/backups/unknown/restore")), 404);
}

TEST_F(ServerTest, ExportsFiles) {
    database.entries().add_window(
        {.range = range(0, 100), .window = {.app = "a.exe", .title = "Notes"}});
    for (const std::string type : {"csv", "json"}) {
        const auto file = client.Get("/api/export/" + type);
        ASSERT_EQ(status_of(file), 200);
        EXPECT_NE(file->body.find("Notes"), std::string::npos);
        EXPECT_TRUE(file->get_header_value("Content-Disposition").ends_with("." + type + "\""));
    }
}

TEST_F(ServerTest, ReportsAPortThatIsTaken) {
    EXPECT_THROW(
        const Server second(database, backups, controls, recorder, pages, "", server.port()),
        std::runtime_error);
}

}
}
