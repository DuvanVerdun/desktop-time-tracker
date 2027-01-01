#include "core/totals.h"

#include <gtest/gtest.h>

namespace core {
namespace {

using std::chrono::milliseconds;

Block block(int start, int end, const char* app, bool watching = false, const char* address = "") {
    return {.range = {.start = TimePoint{milliseconds{start}}, .end = TimePoint{milliseconds{end}}},
            .window = Window{.app = app, .title = "", .address = address},
            .watching = watching};
}

Block titled(int start, int end, const char* app, const char* title) {
    Block result = block(start, end, app);
    result.window = Window{.app = app, .title = title};
    return result;
}

TEST(TotalsTest, AddsUpEachPlaceLongestFirst) {
    Block away = block(30, 1000, "");
    away.window.reset();
    const std::vector<Block> blocks{block(0, 10, "a.exe"), block(10, 30, "b.exe"), away,
                                    block(1000, 1015, "a.exe", true)};

    EXPECT_EQ(
        total_per_place(blocks),
        (std::vector<PlaceTotal>{{.app = "a.exe", .website = "", .total = milliseconds{25}},
                                 {.app = "b.exe", .website = "", .total = milliseconds{20}}}));
}

TEST(TotalsTest, SplitsABrowserByWebsite) {
    const std::vector<Block> blocks{
        block(0, 10, "chrome.exe"),
        block(10, 15, "chrome.exe", false, "https://www.news.com/1"),
        block(15, 16, "chrome.exe", false, "https://news.com/2"),
    };

    EXPECT_EQ(total_per_place(blocks),
              (std::vector<PlaceTotal>{
                  {.app = "chrome.exe", .website = "", .total = milliseconds{10}},
                  {.app = "chrome.exe", .website = "news.com", .total = milliseconds{6}}}));
}

TEST(TotalsTest, AddsUpEachTitleOfAPlace) {
    const std::vector<Block> blocks{titled(0, 10, "a.exe", "Notes"),
                                    titled(10, 30, "b.exe", "Notes"),
                                    titled(30, 45, "a.exe", "Notes"), titled(45, 50, "a.exe", "")};

    EXPECT_EQ(
        total_per_title(blocks),
        (std::vector<TitleTotal>{
            {.place = {.app = "a.exe", .website = "", .total = milliseconds{25}}, .title = "Notes"},
            {.place = {.app = "b.exe", .website = "", .total = milliseconds{20}},
             .title = "Notes"}}));
}

TEST(TotalsTest, GivesEachPlaceAndTitleTheCategoryOfMostOfItsTime) {
    std::vector<Block> blocks{titled(0, 10, "a.exe", "Notes"), titled(10, 25, "a.exe", "Notes"),
                              titled(25, 31, "a.exe", "Notes")};
    blocks.at(0).category = 7;
    blocks.at(1).category = 3;
    blocks.at(2).category = 7;

    EXPECT_EQ(total_per_place(blocks).at(0).category, 7);
    EXPECT_EQ(total_per_title(blocks).at(0).place.category, 7);
}

TEST(TotalsTest, AddsUpTheActiveTime) {
    Block away = block(30, 1000, "");
    away.window.reset();
    EXPECT_EQ(total_active(std::vector<Block>{block(0, 30, "a.exe"), away}), milliseconds{30});
}

TEST(TotalsTest, AddsUpEachCategory) {
    std::vector<Block> blocks{block(0, 10, "a.exe"), block(10, 30, "b.exe"),
                              block(30, 35, "c.exe")};
    blocks.at(0).category = 7;
    blocks.at(2).category = 7;

    EXPECT_EQ(total_per_category(blocks),
              (std::vector<CategoryTotal>{{.category = kOther, .total = milliseconds{20}},
                                          {.category = 7, .total = milliseconds{15}}}));
}

}
}
