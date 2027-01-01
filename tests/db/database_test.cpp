#include "db/database.h"

#include <gtest/gtest.h>
#include <sqlite3.h>

#include <filesystem>
#include <future>
#include <string>

namespace db {
namespace {

core::TimePoint at(int seconds) { return core::TimePoint{std::chrono::seconds{seconds}}; }

core::TimeRange range(int start, int end) { return {.start = at(start), .end = at(end)}; }

std::vector<core::WindowEntry> windows_without_ids(const Database& database) {
    auto entries = database.entries().windows(range(0, 100));
    for (core::WindowEntry& entry : entries) {
        entry.id = 0;
    }
    return entries;
}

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
    Database(file()).entries().add_window(entry);

    EXPECT_EQ(windows_without_ids(Database(file())), std::vector{entry});
}

TEST_F(DatabaseTest, MovesTheEndOfAnEntry) {
    Database database(file());
    const auto window = database.entries().add_window(
        {.range = range(10, 10), .window = {.app = "a.exe", .title = "A"}});
    const auto afk = database.entries().add_afk(range(12, 12));
    const auto watching = database.entries().add_watching(range(14, 14));

    database.entries().set_window_end(window, at(30));
    database.entries().set_afk_end(afk, at(25));
    database.entries().set_watching_end(watching, at(18));

    EXPECT_EQ(database.entries().windows(range(0, 100)).at(0).range, range(10, 30));
    EXPECT_EQ(database.entries().afk(range(0, 100)), std::vector{range(12, 25)});
    EXPECT_EQ(database.entries().watching(range(0, 100)), std::vector{range(14, 18)});
}

TEST_F(DatabaseTest, ReturnsOnlyOverlappingEntriesOldestFirst) {
    Database database(file());
    for (const int start : {40, 0, 20, 10}) {
        database.entries().add_window(
            {.range = range(start, start + 10), .window = {.app = "a.exe", .title = ""}});
    }

    const auto found = database.entries().windows(range(15, 40));

    ASSERT_EQ(found.size(), 2);
    EXPECT_EQ(found.at(0).range, range(10, 20));
    EXPECT_EQ(found.at(1).range, range(20, 30));
}

TEST_F(DatabaseTest, AddsHistoryAndFindsTheFirstEntry) {
    Database database(file());
    EXPECT_EQ(database.entries().first_entry(), std::nullopt);
    const core::WindowEntry entry{.range = range(30, 40), .window = {.app = "a.exe", .title = ""}};

    database.entries().add_history(std::vector{entry}, std::vector{range(20, 25)});

    EXPECT_EQ(database.entries().first_entry(), at(20));
    EXPECT_EQ(windows_without_ids(database), std::vector{entry});
    EXPECT_EQ(database.entries().afk(range(0, 100)), std::vector{range(20, 25)});
}

TEST_F(DatabaseTest, RemembersExcludedApps) {
    Database database(file());
    database.settings().exclude_app("b.exe");
    database.settings().exclude_app("a.exe");
    database.settings().exclude_app("A.EXE");
    EXPECT_EQ(database.settings().excluded_apps(), (std::vector<std::string>{"a.exe", "b.exe"}));

    database.settings().include_app("A.exe");
    EXPECT_EQ(database.settings().excluded_apps(), std::vector<std::string>{"b.exe"});
}

TEST_F(DatabaseTest, RemembersTitleFilters) {
    Database database(file());
    EXPECT_TRUE(database.settings().title_filters().empty());
    database.settings().set_title_filters(std::vector<std::string>{"bank", "bank", "chat"});
    EXPECT_EQ(database.settings().title_filters(), (std::vector<std::string>{"bank", "chat"}));

    database.settings().set_title_filters({});
    EXPECT_TRUE(database.settings().title_filters().empty());
}

TEST_F(DatabaseTest, RemembersWhetherVideosCount) {
    EXPECT_TRUE(Database(file()).settings().counts_videos());
    Database(file()).settings().set_counts_videos(false);
    EXPECT_FALSE(Database(file()).settings().counts_videos());
    Database(file()).settings().set_counts_videos(true);
    EXPECT_TRUE(Database(file()).settings().counts_videos());
}

TEST_F(DatabaseTest, StartsWithFiveCategories) {
    const Database database(file());
    const auto categories = database.categories().all();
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
    database.categories().add("Sport");
    const core::CategoryId sport = database.categories().all().back().id;
    database.categories().rename(sport, "Sports");
    database.categories().add_rule(sport, core::RuleKind::App, "spotify");
    database.categories().add_rule(sport, core::RuleKind::Title, "football");

    const core::Category added = database.categories().all().back();
    EXPECT_EQ(added.name, "Sports");
    ASSERT_EQ(added.rules.size(), 2);
    EXPECT_EQ(added.rules.at(1).kind, core::RuleKind::Title);
    EXPECT_EQ(database.categories().all().at(3).rules.size(), 4) << "the rule moved";

    database.categories().remove_rule(added.rules.at(0).id);
    EXPECT_EQ(database.categories().all().back().rules.size(), 1);
    database.categories().remove(sport);
    EXPECT_EQ(database.categories().all().size(), 5);
    EXPECT_THROW(database.categories().add_rule(sport, core::RuleKind::App, "a"), DatabaseError);
}

TEST_F(DatabaseTest, ChoosesCategoriesAndUndoesIt) {
    Database database(file());
    const auto first = database.entries().add_window(
        {.range = range(0, 10), .window = {.app = "a.exe", .title = ""}});
    const auto second = database.entries().add_window(
        {.range = range(10, 20), .window = {.app = "a.exe", .title = ""}});
    const auto chosen = [&] {
        std::vector<std::optional<core::CategoryId>> found;
        for (const core::WindowEntry& entry : database.entries().windows(range(0, 100))) {
            found.push_back(entry.chosen_category);
        }
        return found;
    };
    using Choices = std::vector<core::CategoryChoice>;

    EXPECT_EQ(database.edits().choose_categories(Choices{{.entry = first, .category = 2}}),
              (Choices{{.entry = first, .category = std::nullopt}}));
    const auto previous = database.edits().choose_categories(
        Choices{{.entry = first, .category = core::kOther}, {.entry = second, .category = 1}});
    EXPECT_EQ(chosen(), (std::vector<std::optional<core::CategoryId>>{core::kOther, 1}));

    database.edits().choose_categories(previous);
    EXPECT_EQ(chosen(), (std::vector<std::optional<core::CategoryId>>{2, std::nullopt}));

    database.categories().remove(2);
    EXPECT_EQ(chosen().at(0), std::nullopt);
    database.edits().choose_categories(Choices{{.entry = 999, .category = 1}});
}

TEST_F(DatabaseTest, LabelsTimeAway) {
    Database database(file());
    database.edits().set_away_label({.range = range(10, 20), .text = "Lunch"});
    database.edits().set_away_label({.range = range(30, 40), .text = "Walk"});
    database.edits().set_away_label({.range = range(15, 25), .text = "Gym"});

    EXPECT_EQ(database.edits().away_labels(range(0, 30)),
              (std::vector<core::AwayLabel>{{.range = range(15, 25), .text = "Gym"}}));
    database.edits().set_away_label({.range = range(15, 25), .text = ""});
    EXPECT_EQ(database.edits().away_labels(range(0, 100)).size(), 1);
}

TEST_F(DatabaseTest, DeletesARangeAndCutsWhatIsPartlyInside) {
    Database database(file());
    const core::Window window{.app = "a.exe", .title = "A", .address = "https://a.com"};
    const auto id = database.entries().add_window({.range = range(0, 50), .window = window});
    database.entries().add_window({.range = range(50, 60), .window = window});
    database.edits().choose_categories(
        std::vector<core::CategoryChoice>{{.entry = id, .category = 1}});
    database.entries().add_afk(range(10, 30));
    database.entries().add_watching(range(35, 80));
    database.edits().set_away_label({.range = range(10, 30), .text = "Lunch"});

    database.edits().delete_range(range(20, 40));

    EXPECT_EQ(windows_without_ids(database),
              (std::vector<core::WindowEntry>{
                  {.range = range(0, 20), .window = window, .chosen_category = 1},
                  {.range = range(40, 50), .window = window, .chosen_category = 1},
                  {.range = range(50, 60), .window = window}}));
    EXPECT_EQ(database.entries().afk(range(0, 100)), std::vector{range(10, 20)});
    EXPECT_EQ(database.entries().watching(range(0, 100)), std::vector{range(40, 80)});
    EXPECT_EQ(database.edits().away_labels(range(0, 100)),
              (std::vector<core::AwayLabel>{{.range = range(10, 20), .text = "Lunch"}}));

    database.edits().delete_range(range(0, 100));
    EXPECT_EQ(database.entries().first_entry(), std::nullopt);
}

TEST_F(DatabaseTest, UpgradesTheFirstVersionAndKeepsItsEntries) {
    const core::WindowEntry entry{.range = range(10, 20), .window = {.app = "a.exe", .title = "A"}};
    Database(file()).entries().add_window(entry);
    run("DROP TABLE watching_entries; DROP TABLE settings; DROP TABLE title_filters;"
        "DROP TABLE chosen_categories; DROP TABLE away_labels;"
        "DROP TABLE category_rules; DROP TABLE categories;"
        "ALTER TABLE window_entries DROP COLUMN address; PRAGMA user_version = 1");

    Database upgraded(file());
    upgraded.entries().add_watching(range(12, 15));

    EXPECT_EQ(windows_without_ids(upgraded), std::vector{entry});
    EXPECT_EQ(upgraded.entries().watching(range(0, 100)), std::vector{range(12, 15)});
}

TEST_F(DatabaseTest, KeepsTheChangesOfSeveralThreadsApart) {
    constexpr int kTimes = 200;
    Database database(file());
    const auto repeat = [](const auto& change) {
        return std::async(std::launch::async, [change] {
            for (int time = 0; time < kTimes; ++time) {
                change(time);
            }
        });
    };
    const std::vector<std::string> words{"bank", "chat"};

    auto filters = repeat([&](int) { database.settings().set_title_filters(words); });
    auto history = repeat(
        [&](int time) { database.entries().add_history({}, std::vector{range(time, time + 1)}); });
    auto entries = repeat([&](int time) {
        database.entries().add_window({.range = range(time, time + 1), .window = {.app = "a.exe"}});
    });

    EXPECT_NO_THROW(filters.get());
    EXPECT_NO_THROW(history.get());
    EXPECT_NO_THROW(entries.get());
    EXPECT_EQ(database.entries().windows(range(0, kTimes)).size(), kTimes);
    EXPECT_EQ(database.entries().afk(range(0, kTimes)).size(), kTimes);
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
