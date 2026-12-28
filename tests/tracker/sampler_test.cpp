#include "tracker/sampler.h"

#include <gtest/gtest.h>

namespace tracker {
namespace {

using std::chrono::milliseconds;

TEST(IdleTimeTest, SubtractsTheLastInput) { EXPECT_EQ(idle_time(5000, 2000), milliseconds{3000}); }

TEST(IdleTimeTest, WorksWhenTheCounterRestarts) {
    EXPECT_EQ(idle_time(500, 0xFFFF'FFFF), milliseconds{501});
}

TEST(IdleTimeTest, TreatsNewerInputAsNoIdleTime) {
    EXPECT_EQ(idle_time(2000, 2015), milliseconds{0});
}

}
}
