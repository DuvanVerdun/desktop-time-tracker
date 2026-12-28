#include "core/time_range.h"

#include <gtest/gtest.h>

namespace core {
namespace {

TimeRange range(int start, int end) {
    return {.start = TimePoint{std::chrono::seconds{start}},
            .end = TimePoint{std::chrono::seconds{end}}};
}

TEST(OverlapTest, ReturnsTheSharedPart) {
    EXPECT_EQ(overlap(range(0, 10), range(5, 20)), range(5, 10));
}

TEST(OverlapTest, IsEmptyWhenRangesOnlyTouch) {
    EXPECT_EQ(overlap(range(0, 5), range(5, 10)), std::nullopt);
}

}
}
