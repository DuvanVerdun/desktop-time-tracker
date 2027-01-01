#include "server/server_fixture.h"

namespace server {
namespace {

using nlohmann::json;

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

}
}
