#include "core/categories.h"

#include <gtest/gtest.h>

namespace core {
namespace {

constexpr CategoryId kWork = 1;
constexpr CategoryId kLearning = 2;
constexpr CategoryId kFun = 3;

std::vector<Category> categories() {
    return {{.id = kWork,
             .name = "Work",
             .rules = {{.kind = RuleKind::App, .value = "vs code"},
                       {.kind = RuleKind::App, .value = "tool.exe"},
                       {.kind = RuleKind::Website, .value = "docs.example.com"}}},
            {.id = kLearning,
             .name = "Learning",
             .rules = {{.kind = RuleKind::Title, .value = "Course"}}},
            {.id = kFun,
             .name = "Fun",
             .rules = {{.kind = RuleKind::App, .value = "Chrome"},
                       {.kind = RuleKind::Website, .value = "example.com"}}}};
}

CategoryId category_of(const Window& window) {
    return Categorizer(categories()).category_of(window);
}

TEST(CategoriesTest, MatchesAppsByAnyOfTheirNames) {
    EXPECT_EQ(category_of({.app = "Code.exe"}), kWork);
    EXPECT_EQ(category_of({.app = "Tool.EXE"}), kWork);
    EXPECT_EQ(category_of({.app = "other.exe"}), kOther);
}

TEST(CategoriesTest, TitleBeatsWebsiteAndWebsiteBeatsApp) {
    Window window{.app = "chrome.exe", .title = "News", .address = ""};
    EXPECT_EQ(category_of(window), kFun);
    window.address = "https://docs.example.com/a";
    EXPECT_EQ(category_of(window), kWork);
    window.title = "A free COURSE";
    EXPECT_EQ(category_of(window), kLearning);
}

TEST(CategoriesTest, MatchesTheClosestWebsite) {
    const auto site = [](const char* address) {
        return category_of({.app = "a.exe", .title = "", .address = address});
    };
    EXPECT_EQ(site("https://www.example.com"), kFun);
    EXPECT_EQ(site("https://shop.example.com"), kFun);
    EXPECT_EQ(site("https://docs.example.com"), kWork);
    EXPECT_EQ(site("https://notexample.com"), kOther);
}

TEST(CategoriesTest, PrefersWhatTheUserChose) {
    std::vector<Block> blocks(2, Block{.window = Window{.app = "chrome.exe"}});
    blocks.at(0).chosen_category = kWork;
    blocks.at(1).chosen_category = kOther;
    Categorizer(categories()).categorize(blocks);

    EXPECT_EQ(blocks.at(0).category, kWork);
    EXPECT_EQ(blocks.at(1).category, kOther);
}

TEST(CategoriesTest, LeavesTimeAwayWithoutACategory) {
    std::vector<Block> blocks(2);
    blocks.at(0).window = Window{.app = "chrome.exe"};
    Categorizer(categories()).categorize(blocks);

    EXPECT_EQ(blocks.at(0).category, kFun);
    EXPECT_EQ(blocks.at(1).category, kOther);
}

}
}
