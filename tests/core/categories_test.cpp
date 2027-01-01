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

TEST(CategoriesTest, GuessesWhatATextMeans) {
    const std::vector<std::string> apps{"Code.exe", "Spotify"};
    const auto guess = [&](const char* text) {
        const CategoryRule rule = guess_rule(text, apps);
        return std::string(to_text(rule.kind)) + ' ' + rule.value;
    };

    EXPECT_EQ(guess("vs code"), "app VS Code");
    EXPECT_EQ(guess("code"), "app VS Code");
    EXPECT_EQ(guess("spotify"), "app Spotify");
    EXPECT_EQ(guess("game.exe"), "app Game");
    EXPECT_EQ(guess("https://www.Example.com/page"), "website example.com");
    EXPECT_EQ(guess("localhost:8000"), "website localhost:8000");
    EXPECT_EQ(guess("tutorial"), "title tutorial");
    EXPECT_EQ(guess("vol. 2"), "title vol. 2");
}

TEST(CategoriesTest, KeepsNamesApart) {
    EXPECT_TRUE(is_name_taken("WORK", kOther, categories()));
    EXPECT_TRUE(is_name_taken("Work", kFun, categories()));
    EXPECT_TRUE(is_name_taken("other", kOther, categories()));
    EXPECT_FALSE(is_name_taken("work", kWork, categories()));
    EXPECT_FALSE(is_name_taken("Sport", kOther, categories()));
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
