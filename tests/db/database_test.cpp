#include "db/database.h"

#include <gtest/gtest.h>
#include <sqlite3.h>

#include <filesystem>
#include <string>

namespace db {
namespace {

core::TimePoint at(int seconds) { return core::TimePoint{std::chrono::seconds{seconds}}; }

core::TimeRange range(int start, int end) { return {.start = at(start), .end = at(end)}; }

class DatabaseTest : public testing::Test {
  protected:
    void SetUp() override {
        const auto* test = testing::UnitTest::GetInstance()->current_test_info();
        folder_ = std::filesystem::temp_directory_path() / u8"tracker prueba ñ" / test->name();
        std::filesystem::remove_all(folder_);
        std::filesystem::create_directories(folder_);
    }

    void TearDown() override { std::filesystem::remove_all(folder_); }

    [[nodiscard]] std::filesystem::path file() const { return folder_ / "test.db"; }

    void run(const char* sql) const {
        const std::u8string path = file().u8string();
        sqlite3* connection = nullptr;
        ASSERT_EQ(sqlite3_open(std::string(path.begin(), path.end()).c_str(), &connection),
                  SQLITE_OK);
        EXPECT_EQ(sqlite3_exec(connection, sql, nullptr, nullptr, nullptr), SQLITE_OK);
        ASSERT_EQ(sqlite3_close(connection), SQLITE_OK);
    }

  private:
    std::filesystem::path folder_;
};

TEST_F(DatabaseTest, KeepsEntriesAfterReopening) {
    const core::WindowEntry entry{
        .range = range(10, 20),
        .window = {
            .app = "chrome.exe", .title = "Año nuevo ✓", .address = "https://example.com/a"}};
    Database(file()).add_window(entry);

    EXPECT_EQ(Database(file()).windows(range(0, 100)), std::vector{entry});
}

TEST_F(DatabaseTest, MovesTheEndOfAnEntry) {
    Database database(file());
    const auto window =
        database.add_window({.range = range(10, 10), .window = {.app = "a.exe", .title = "A"}});
    const auto afk = database.add_afk(range(12, 12));
    const auto watching = database.add_watching(range(14, 14));

    database.set_window_end(window, at(30));
    database.set_afk_end(afk, at(25));
    database.set_watching_end(watching, at(18));

    EXPECT_EQ(database.windows(range(0, 100)).at(0).range, range(10, 30));
    EXPECT_EQ(database.afk(range(0, 100)), std::vector{range(12, 25)});
    EXPECT_EQ(database.watching(range(0, 100)), std::vector{range(14, 18)});
}

TEST_F(DatabaseTest, ReturnsOnlyOverlappingEntriesOldestFirst) {
    Database database(file());
    for (const int start : {40, 0, 20, 10}) {
        database.add_window(
            {.range = range(start, start + 10), .window = {.app = "a.exe", .title = ""}});
    }

    const auto found = database.windows(range(15, 40));

    ASSERT_EQ(found.size(), 2);
    EXPECT_EQ(found.at(0).range, range(10, 20));
    EXPECT_EQ(found.at(1).range, range(20, 30));
}

TEST_F(DatabaseTest, AddsHistoryAndFindsTheFirstEntry) {
    Database database(file());
    EXPECT_EQ(database.first_entry(), std::nullopt);
    const core::WindowEntry entry{.range = range(30, 40), .window = {.app = "a.exe", .title = ""}};

    database.add_history(std::vector{entry}, std::vector{range(20, 25)});

    EXPECT_EQ(database.first_entry(), at(20));
    EXPECT_EQ(database.windows(range(0, 100)), std::vector{entry});
    EXPECT_EQ(database.afk(range(0, 100)), std::vector{range(20, 25)});
}

TEST_F(DatabaseTest, RemembersExcludedApps) {
    Database database(file());
    database.exclude_app("b.exe");
    database.exclude_app("a.exe");
    database.exclude_app("A.EXE");
    EXPECT_EQ(database.excluded_apps(), (std::vector<std::string>{"a.exe", "b.exe"}));

    database.include_app("A.exe");
    EXPECT_EQ(database.excluded_apps(), std::vector<std::string>{"b.exe"});
}

TEST_F(DatabaseTest, RemembersTitleFilters) {
    Database database(file());
    EXPECT_TRUE(database.title_filters().empty());
    database.set_title_filters(std::vector<std::string>{"bank", "bank", "chat"});
    EXPECT_EQ(database.title_filters(), (std::vector<std::string>{"bank", "chat"}));

    database.set_title_filters({});
    EXPECT_TRUE(database.title_filters().empty());
}

TEST_F(DatabaseTest, RemembersWhetherVideosCount) {
    EXPECT_TRUE(Database(file()).counts_videos());
    Database(file()).set_counts_videos(false);
    EXPECT_FALSE(Database(file()).counts_videos());
    Database(file()).set_counts_videos(true);
    EXPECT_TRUE(Database(file()).counts_videos());
}

TEST_F(DatabaseTest, StartsWithFiveCategories) {
    const Database database(file());
    const auto categories = database.categories();
    ASSERT_EQ(categories.size(), 5);
    EXPECT_EQ(categories.front().name, "Work");
    EXPECT_EQ(categories.front().rules.at(0).value, "VS Code");
    EXPECT_EQ(categories.front().rules.at(2).kind, core::RuleKind::Website);
    for (const core::Category& category : categories) {
        EXPECT_EQ(category.rules.size(), 5) << category.name;
    }
}

TEST_F(DatabaseTest, ChangesCategoriesAndRules) {
    Database database(file());
    database.add_category("Sport");
    const core::CategoryId sport = database.categories().back().id;
    database.rename_category(sport, "Sports");
    database.add_rule(sport, core::RuleKind::App, "spotify");
    database.add_rule(sport, core::RuleKind::Title, "football");

    const core::Category added = database.categories().back();
    EXPECT_EQ(added.name, "Sports");
    ASSERT_EQ(added.rules.size(), 2);
    EXPECT_EQ(added.rules.at(1).kind, core::RuleKind::Title);
    EXPECT_EQ(database.categories().at(3).rules.size(), 4) << "the rule moved";

    database.delete_rule(added.rules.at(0).id);
    EXPECT_EQ(database.categories().back().rules.size(), 1);
    database.delete_category(sport);
    EXPECT_EQ(database.categories().size(), 5);
    EXPECT_THROW(database.add_rule(sport, core::RuleKind::App, "a"), DatabaseError);
}

TEST_F(DatabaseTest, UpgradesTheFirstVersionAndKeepsItsEntries) {
    const core::WindowEntry entry{.range = range(10, 20), .window = {.app = "a.exe", .title = "A"}};
    Database(file()).add_window(entry);
    run("DROP TABLE watching_entries; DROP TABLE settings; DROP TABLE title_filters;"
        "DROP TABLE category_rules; DROP TABLE categories;"
        "ALTER TABLE window_entries DROP COLUMN address; PRAGMA user_version = 1");

    Database upgraded(file());
    upgraded.add_watching(range(12, 15));

    EXPECT_EQ(upgraded.windows(range(0, 100)), std::vector{entry});
    EXPECT_EQ(upgraded.watching(range(0, 100)), std::vector{range(12, 15)});
}

TEST_F(DatabaseTest, RefusesFilesFromANewerVersion) {
    {
        const Database create(file());
    }
    run("PRAGMA user_version = 999");

    EXPECT_THROW(const Database newer(file()), DatabaseError);
}

TEST_F(DatabaseTest, ReportsAFolderThatDoesNotExist) {
    EXPECT_THROW(const Database missing(file() / "missing" / "test.db"), DatabaseError);
}

}
}
