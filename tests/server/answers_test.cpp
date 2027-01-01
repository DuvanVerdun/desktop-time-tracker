#include <fstream>

#include "server/server_fixture.h"

namespace server {
namespace {

using nlohmann::json;

json read_example(const std::string& name) {
    std::ifstream file(std::filesystem::path(ANSWERS_FOLDER) / (name + ".json"));
    return json::parse(file);
}

class AnswersTest : public ServerTest {
  protected:
    void SetUp() override {
        ServerTest::SetUp();
        for (const core::Category& category : database.categories().all()) {
            database.categories().remove(category.id);
        }
        client.Post("/api/categories", R"({"name": "Work"})", "application/json");
        const std::int64_t work = database.categories().all().front().id;
        for (const char* rule : {"editor.exe", "example.com", "report"}) {
            client.Post("/api/categories/" + std::to_string(work) + "/rules",
                        json{{"value", rule}}.dump(), "application/json");
        }
        database.entries().add_window(
            {.range = range(0, 1000),
             .window = {
                 .app = "chrome.exe", .title = "News", .address = "https://example.com/today"}});
        database.entries().add_window(
            {.range = range(1000, 1500), .window = {.app = "player.exe", .title = "Film"}});
        database.entries().add_watching(range(1200, 1500));
        database.entries().add_afk(range(1500, 2000));
        database.edits().set_away_label({.range = range(1500, 2000), .text = "Lunch film"});
        controls.set_title_filters({"bank"});
        backups.save_daily(range(0, 1).start + std::chrono::hours{60});
    }
};

TEST_F(AnswersTest, MatchTheExamplesThatThePageIsCheckedWith) {
    const std::map<std::string, std::string> requests{
        {"timeline", "/api/timeline?from=0&to=2000"},
        {"totals", "/api/totals?from=0&to=2000"},
        {"active-time", "/api/active-time?from=0&to=2000"},
        {"search", "/api/search?words=film&since=0"},
        {"categories", "/api/categories"},
        {"status", "/api/status"},
        {"backups", "/api/backups"}};
    for (const auto& [name, request] : requests) {
        EXPECT_EQ(body_of(client.Get(request)), read_example(name)) << name;
    }
}

}
}
