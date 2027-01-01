#include "server/server_fixture.h"

namespace server {
namespace {

using nlohmann::json;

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

}
}
