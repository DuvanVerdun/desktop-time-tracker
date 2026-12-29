#include "core/totals.h"

#include <gtest/gtest.h>

namespace core {
namespace {

using std::chrono::milliseconds;

Block block(int start, int end, const char* app, bool watching = false) {
    return {.range = {.start = TimePoint{milliseconds{start}}, .end = TimePoint{milliseconds{end}}},
            .window = Window{.app = app, .title = ""},
            .watching = watching};
}

TEST(TotalsTest, AddsUpEachAppLongestFirst) {
    Block away = block(30, 1000, "");
    away.window.reset();
    const std::vector<Block> blocks{block(0, 10, "a.exe"), block(10, 30, "b.exe"), away,
                                    block(1000, 1015, "a.exe", true)};

    EXPECT_EQ(total_per_app(blocks),
              (std::vector<AppTotal>{{.app = "a.exe", .total = milliseconds{25}},
                                     {.app = "b.exe", .total = milliseconds{20}}}));
}

}
}
