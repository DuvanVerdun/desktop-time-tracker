#include "core/app_name.h"

#include <gtest/gtest.h>

namespace core {
namespace {

TEST(AppNameTest, UsesTheNamePeopleKnow) {
    EXPECT_EQ(app_name("Code.exe"), "VS Code");
    EXPECT_EQ(app_name("EXPLORER.EXE"), "File Explorer");
    EXPECT_EQ(app_name("WhatsApp.Root.exe"), "WhatsApp");
}

TEST(AppNameTest, CleansTheNameOfOtherPrograms) {
    EXPECT_EQ(app_name("chrome.exe"), "Chrome");
    EXPECT_EQ(app_name("My Tool.EXE"), "My Tool");
    EXPECT_EQ(app_name("Unknown app"), "Unknown app");
    EXPECT_EQ(app_name(""), "");
}

}
}
