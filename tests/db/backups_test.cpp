#include "db/backups.h"

#include <gtest/gtest.h>

#include <fstream>

namespace db {
namespace {

using std::chrono::days;

constexpr core::TimePoint kNoon{std::chrono::sys_days{std::chrono::January / 10 / 2026} +
                                std::chrono::hours{12}};

core::TimeRange range(int start, int end) {
    return {.start = core::TimePoint{std::chrono::seconds{start}},
            .end = core::TimePoint{std::chrono::seconds{end}}};
}

class BackupsTest : public testing::Test {
  protected:
    void SetUp() override {
        const auto* test = testing::UnitTest::GetInstance()->current_test_info();
        folder = std::filesystem::temp_directory_path() / u8"backups ñ" / test->name();
        std::filesystem::remove_all(folder);
        std::filesystem::create_directories(folder);
    }

    void TearDown() override { std::filesystem::remove_all(folder); }

    void add_window(int start) {
        database.entries().add_window(
            {.range = range(start, start + 10), .window = {.app = "a.exe", .title = ""}});
    }

    [[nodiscard]] std::size_t count_windows() const {
        return database.entries().windows(range(0, 1000)).size();
    }

    std::filesystem::path folder;
    Database database{":memory:"};
};

TEST_F(BackupsTest, KeepsTheLastDays) {
    Backups backups(database, folder / "backups");
    EXPECT_TRUE(backups.names().empty());
    for (int day = 0; day < 9; ++day) {
        backups.save_daily(kNoon + days{day});
        backups.save_daily(kNoon + days{day});
    }

    EXPECT_EQ(backups.problem(), "");
    const auto names = backups.names();
    ASSERT_EQ(names.size(), Backups::kKept);
    EXPECT_EQ(names.front(), "2026-01-18");
    EXPECT_EQ(names.back(), "2026-01-12");
}

TEST_F(BackupsTest, IgnoresOtherFiles) {
    std::ofstream(folder / "notes.db") << "mine";
    std::ofstream(folder / "2026-01-01.txt") << "mine";
    EXPECT_TRUE(Backups(database, folder).names().empty());
}

TEST_F(BackupsTest, RestoresACopyAndCanGoBack) {
    Backups backups(database, folder);
    add_window(0);
    backups.save_daily(kNoon);
    add_window(10);
    database.settings().exclude_app("b.exe");

    EXPECT_FALSE(backups.restore("2020-01-01"));
    EXPECT_FALSE(backups.restore("../other"));
    EXPECT_TRUE(backups.restore("2026-01-10"));
    EXPECT_EQ(count_windows(), 1);
    EXPECT_TRUE(database.settings().excluded_apps().empty());

    const std::string before(Backups::kBeforeRestore);
    EXPECT_EQ(backups.names(), (std::vector<std::string>{"2026-01-10", before}));
    EXPECT_TRUE(backups.restore(before));
    EXPECT_EQ(count_windows(), 2);
    EXPECT_TRUE(backups.restore(before));
    EXPECT_EQ(count_windows(), 1);
}

TEST_F(BackupsTest, RestoresIntoAFile) {
    Database other(folder / "tracker.db");
    Backups backups(other, folder / "backups");
    backups.save_daily(kNoon);
    other.entries().add_afk(range(0, 10));

    EXPECT_TRUE(backups.restore("2026-01-10"));
    EXPECT_TRUE(other.entries().afk(range(0, 100)).empty());
    other.entries().add_afk(range(20, 30));
    EXPECT_EQ(Database(folder / "tracker.db").entries().afk(range(0, 100)).size(), 1);
}

TEST_F(BackupsTest, KeepsTheDataWhenACopyIsDamaged) {
    add_window(0);
    Backups backups(database, folder);
    std::ofstream(folder / "2026-01-01.db") << std::string(5000, 'x');

    EXPECT_THROW(backups.restore("2026-01-01"), DatabaseError);
    EXPECT_EQ(count_windows(), 1);
    EXPECT_FALSE(std::filesystem::exists(folder / "unfinished.tmp"));
}

TEST_F(BackupsTest, DeletesTimeFromEveryCopy) {
    Backups backups(database, folder);
    add_window(0);
    add_window(10);
    backups.save_daily(kNoon);
    backups.delete_range(range(0, 10));

    EXPECT_TRUE(backups.restore("2026-01-10"));
    EXPECT_EQ(count_windows(), 1);
}

TEST_F(BackupsTest, DeletesTimeFromTheOtherCopiesIfOneIsDamaged) {
    Backups backups(database, folder);
    add_window(0);
    backups.save_daily(kNoon);
    std::ofstream(folder / "2026-01-11.db") << std::string(5000, 'x');

    EXPECT_THROW(backups.delete_range(range(0, 10)), DatabaseError);
    EXPECT_TRUE(backups.restore("2026-01-10"));
    EXPECT_EQ(count_windows(), 0);
}

TEST_F(BackupsTest, TellsWhyACopyFailed) {
    std::ofstream(folder / "file") << "not a folder";
    Backups backups(database, folder / "file");
    backups.save_daily(kNoon);
    EXPECT_NE(backups.problem(), "");
}

}
}
