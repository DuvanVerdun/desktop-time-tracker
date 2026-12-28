#include "core/controls.h"

#include <gtest/gtest.h>

namespace core {
namespace {

TEST(ControlsTest, ChangesWhichAppsAreExcluded) {
    Controls controls({"b.exe"});
    controls.exclude_app("a.exe");
    EXPECT_EQ(controls.excluded_apps(), (std::vector<std::string>{"a.exe", "b.exe"}));
    EXPECT_TRUE(controls.excludes("a.exe"));

    EXPECT_TRUE(controls.excludes("A.EXE"));

    controls.include_app("A.exe");
    controls.include_app("never-added.exe");
    EXPECT_FALSE(controls.excludes("a.exe"));
}

}
}
