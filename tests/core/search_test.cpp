#include "core/search.h"

#include <gtest/gtest.h>

namespace core {
namespace {

using std::chrono::seconds;

TimeRange range(int start, int end) {
    return {.start = TimePoint{seconds{start}}, .end = TimePoint{seconds{end}}};
}

class SearchTest : public testing::Test {
  protected:
    [[nodiscard]] std::vector<SearchResult> find(const char* query) const {
        return search(query, windows, afk, labels, Categorizer(categories)).results;
    }

    Window notes{.app = "Code.exe", .title = "Año nuevo"};
    Window news{.app = "chrome.exe", .title = "News", .address = "https://news.com/today"};
    std::vector<WindowEntry> windows{{.range = range(0, 10), .window = notes},
                                     {.range = range(10, 30), .window = news},
                                     {.range = range(30, 40), .window = notes}};
    std::vector<TimeRange> afk{range(20, 25)};
    std::vector<Category> categories{
        {.id = 2, .name = "Fun", .rules = {{.kind = RuleKind::App, .value = "Chrome"}}}};
    std::vector<AwayLabel> labels{{.range = range(20, 25), .text = "Lunch"}};
};

TEST_F(SearchTest, FindsAllWordsAnywhereAndAddsUpTheTime) {
    EXPECT_EQ(find("AÑO vs code"),
              (std::vector<SearchResult>{
                  {.window = notes, .label = "", .total = seconds{20}, .last = range(30, 40)}}));
    EXPECT_TRUE(find("año chrome").empty());
}

TEST_F(SearchTest, SearchesAddressesAndSkipsTimeAway) {
    EXPECT_EQ(find("today"), (std::vector<SearchResult>{{.window = news,
                                                         .label = "",
                                                         .category = 2,
                                                         .total = seconds{15},
                                                         .last = range(25, 30)}}));
}

TEST_F(SearchTest, FindsLabelsOfTimeAway) {
    EXPECT_EQ(find("lun"), (std::vector<SearchResult>{{.window = std::nullopt,
                                                       .label = "Lunch",
                                                       .total = seconds{5},
                                                       .last = range(20, 25)}}));
}

TEST_F(SearchTest, ShowsTheMostRecentFirst) {
    const auto results = find("n");
    ASSERT_EQ(results.size(), 3);
    EXPECT_EQ(results.at(0).window, notes);
    EXPECT_EQ(results.at(1).window, news);
}

TEST_F(SearchTest, AddsUpTheTimeSinceAMoment) {
    const auto stretches = search("n", windows, afk, labels, Categorizer(categories)).stretches;
    const auto since = [&](int start) { return total_since(TimePoint{seconds{start}}, stretches); };

    EXPECT_EQ(since(0), seconds{40});
    EXPECT_EQ(since(28), seconds{12});
    EXPECT_EQ(since(100), seconds{0});
}

TEST_F(SearchTest, FindsNothingWithoutWords) {
    EXPECT_TRUE(find("").empty());
    EXPECT_TRUE(find("  ").empty());
}

}
}
