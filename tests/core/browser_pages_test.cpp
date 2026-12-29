#include "core/browser_pages.h"

#include <gtest/gtest.h>

namespace core {
namespace {

using std::chrono::seconds;

TimePoint at(int second) { return TimePoint{seconds{second}}; }

Sample sample_of(const char* app, int second) {
    return {.at = at(second), .window = Window{.app = app, .title = "News - Google Chrome"}};
}

Page news() { return {.title = "News", .address = "https://news.com/a?user=1"}; }

class BrowserPagesTest : public testing::Test {
  protected:
    [[nodiscard]] Sample complete(Sample sample) const {
        pages.complete(sample);
        return sample;
    }

    BrowserPages pages;
};

TEST_F(BrowserPagesTest, AddsThePageToChromeOnly) {
    pages.report("work", news(), at(0));

    EXPECT_EQ(complete(sample_of("Chrome.exe", 1)).window,
              (Window{.app = "Chrome.exe", .title = "News", .address = "https://news.com/a"}));
    EXPECT_EQ(complete(sample_of("editor.exe", 1)).window, sample_of("editor.exe", 1).window);
}

TEST_F(BrowserPagesTest, HidesPrivateWindows) {
    pages.report("work", std::nullopt, at(0));

    const Sample hidden = complete(sample_of("chrome.exe", 1));

    EXPECT_TRUE(hidden.hidden);
    EXPECT_FALSE(hidden.window);
    EXPECT_FALSE(complete(sample_of("editor.exe", 1)).hidden);
}

TEST_F(BrowserPagesTest, UsesTheProfileInFront) {
    pages.report("home", news(), at(0));
    pages.report("work", Page{.title = "Mail", .address = ""}, at(1));
    pages.report("home", std::nullopt, at(2));

    EXPECT_EQ(complete(sample_of("chrome.exe", 3)).window.value_or(Window{}).title, "Mail");
}

TEST_F(BrowserPagesTest, ForgetsAnAddOnThatIsGone) {
    EXPECT_FALSE(pages.connected(at(0)));
    pages.report("work", std::nullopt, at(0));
    EXPECT_TRUE(pages.connected(at(100)));
    EXPECT_FALSE(pages.connected(at(101)));

    EXPECT_EQ(complete(sample_of("chrome.exe", 101)).window, sample_of("chrome.exe", 101).window);
}

}
}
