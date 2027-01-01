#include "server/server_fixture.h"

namespace server {
namespace {

using nlohmann::json;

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

}
}
