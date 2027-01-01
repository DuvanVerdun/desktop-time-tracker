#include "core/controls.h"

#include <gtest/gtest.h>

namespace core {
namespace {

TEST(ControlsTest, ChangesWhichAppsAreExcluded) {
    Controls controls({"b.exe"});
    controls.exclude_app("a.exe");
    EXPECT_EQ(controls.excluded_apps(), (std::vector<std::string>{"a.exe", "b.exe"}));
    EXPECT_TRUE(controls.hides({.app = "a.exe"}));

    EXPECT_TRUE(controls.hides({.app = "A.EXE"}));

    controls.include_app("A.exe");
    controls.include_app("never-added.exe");
    EXPECT_FALSE(controls.hides({.app = "a.exe"}));
}

TEST(ControlsTest, HidesWindowsWithAFilteredWord) {
    Controls controls({});
    controls.set_title_filters({"bank", "Señal"});
    EXPECT_EQ(controls.title_filters(), (std::vector<std::string>{"bank", "Señal"}));

    EXPECT_TRUE(controls.hides({.app = "a.exe", .title = "My BANK account"}));
    EXPECT_TRUE(controls.hides({.app = "a.exe", .title = "SEÑAL"}));
    EXPECT_TRUE(controls.hides({.app = "a.exe", .title = "", .address = "https://bank.com"}));
    EXPECT_FALSE(controls.hides({.app = "bank.exe", .title = "Notes"}));

    controls.set_title_filters({"bank", "chat", "Bank"});
    EXPECT_EQ(controls.title_filters(), (std::vector<std::string>{"bank", "chat"}));

    controls.set_title_filters({});
    EXPECT_FALSE(controls.hides({.app = "a.exe", .title = "bank"}));
}

}
}
