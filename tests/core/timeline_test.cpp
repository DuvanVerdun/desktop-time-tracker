#include "core/timeline.h"

#include <gtest/gtest.h>

namespace core {
namespace {

Window editor() { return {.app = "editor.exe", .title = "notes"}; }
Window browser() { return {.app = "browser.exe", .title = "news"}; }

TimeRange range(int start, int end) {
    return {.start = TimePoint{std::chrono::seconds{start}},
            .end = TimePoint{std::chrono::seconds{end}}};
}

using Blocks = std::vector<Block>;

TEST(TimelineTest, CutsEntriesToTheRange) {
    const std::vector<WindowEntry> windows{{.range = range(0, 50), .window = editor()},
                                           {.range = range(50, 200), .window = browser()}};

    EXPECT_EQ(build_timeline(range(10, 100), windows, {}, {}),
              (Blocks{{.range = range(10, 50), .window = editor()},
                      {.range = range(50, 100), .window = browser()}}));
}

TEST(TimelineTest, PutsAfkInsteadOfTheWindow) {
    const std::vector<WindowEntry> windows{{.range = range(0, 40), .window = editor()},
                                           {.range = range(40, 100), .window = browser()}};
    const std::vector<TimeRange> afk{range(10, 20), range(30, 60)};

    EXPECT_EQ(build_timeline(range(0, 100), windows, afk, {}),
              (Blocks{{.range = range(0, 10), .window = editor()},
                      {.range = range(10, 20), .window = std::nullopt},
                      {.range = range(20, 30), .window = editor()},
                      {.range = range(30, 60), .window = std::nullopt},
                      {.range = range(60, 100), .window = browser()}}));
}

TEST(TimelineTest, MarksThePartsSpentWatching) {
    const std::vector<WindowEntry> windows{{.range = range(0, 40), .window = editor()},
                                           {.range = range(40, 100), .window = browser()}};
    const std::vector<TimeRange> watching{range(30, 50), range(60, 70)};

    EXPECT_EQ(build_timeline(range(0, 90), windows, {}, watching),
              (Blocks{{.range = range(0, 30), .window = editor()},
                      {.range = range(30, 40), .window = editor(), .watching = true},
                      {.range = range(40, 50), .window = browser(), .watching = true},
                      {.range = range(50, 60), .window = browser()},
                      {.range = range(60, 70), .window = browser(), .watching = true},
                      {.range = range(70, 90), .window = browser()}}));
}

TEST(TimelineTest, ShowsAfkWithoutAnyWindow) {
    const std::vector<TimeRange> afk{range(0, 20), range(20, 30)};

    EXPECT_EQ(build_timeline(range(0, 100), {}, afk, {}),
              (Blocks{{.range = range(0, 30), .window = std::nullopt}}));
}

}
}
