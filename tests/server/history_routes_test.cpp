#include "server/server_fixture.h"

namespace server {
namespace {

using nlohmann::json;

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

TEST_F(ServerTest, RefusesTimesItCannotRead) {
    for (const std::string query :
         {"", "?from=1", "?from=a&to=b", "?from=5&to=5", "?from=1x&to=9"}) {
        EXPECT_EQ(status_of(client.Get("/api/timeline" + query)), 400) << query;
    }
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

}
}
