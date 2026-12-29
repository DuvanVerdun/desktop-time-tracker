#include "tracker/autostart.h"

#include <gtest/gtest.h>
#include <windows.h>

#include <array>
#include <string>

#include "tracker/text.h"

namespace tracker {
namespace {

constexpr const wchar_t* kValueName = L"DesktopTimeTracker";

std::wstring settings_of_this_test() {
    const std::string name = testing::UnitTest::GetInstance()->current_test_info()->name();
    return LR"(Software\DesktopTimeTrackerTest)" + to_utf16(name);
}

class AutostartTest : public testing::Test {
  protected:
    void SetUp() override { RegDeleteTreeW(HKEY_CURRENT_USER, settings.c_str()); }
    void TearDown() override { RegDeleteTreeW(HKEY_CURRENT_USER, settings.c_str()); }

    void set_task_manager_state(BYTE state) const {
        const std::array<BYTE, 12> data{state};
        const std::wstring key = settings + LR"(\Explorer\StartupApproved\Run)";
        ASSERT_EQ(RegSetKeyValueW(HKEY_CURRENT_USER, key.c_str(), kValueName, REG_BINARY,
                                  data.data(), static_cast<DWORD>(data.size())),
                  ERROR_SUCCESS);
    }

    std::wstring settings = settings_of_this_test();
    Autostart autostart{LR"(C:\My apps\tracker.exe)", settings};
};

TEST_F(AutostartTest, IsOffAtFirst) { EXPECT_FALSE(autostart.enabled()); }

TEST_F(AutostartTest, TurnsOnAndOff) {
    autostart.set_enabled(true);
    EXPECT_TRUE(autostart.enabled());
    autostart.set_enabled(false);
    EXPECT_FALSE(autostart.enabled());
}

TEST_F(AutostartTest, CanBeTurnedOffTwice) {
    autostart.set_enabled(false);
    EXPECT_NO_THROW(autostart.set_enabled(false));
}

TEST_F(AutostartTest, SavesTheProgramInQuotes) {
    autostart.set_enabled(true);
    std::array<wchar_t, 100> command{};
    DWORD size = sizeof(command);
    const std::wstring key = settings + LR"(\Run)";
    ASSERT_EQ(RegGetValueW(HKEY_CURRENT_USER, key.c_str(), kValueName, RRF_RT_REG_SZ, nullptr,
                           command.data(), &size),
              ERROR_SUCCESS);
    EXPECT_STREQ(command.data(), LR"("C:\My apps\tracker.exe")");
}

TEST_F(AutostartTest, IsOffIfTheProgramMoved) {
    Autostart(LR"(C:\Old folder\tracker.exe)", settings).set_enabled(true);
    EXPECT_FALSE(autostart.enabled());
}

TEST_F(AutostartTest, FollowsTaskManager) {
    autostart.set_enabled(true);
    set_task_manager_state(3);
    EXPECT_FALSE(autostart.enabled());
    set_task_manager_state(2);
    EXPECT_TRUE(autostart.enabled());
}

TEST_F(AutostartTest, TurnsOnAgainAfterTaskManagerTurnedItOff) {
    autostart.set_enabled(true);
    set_task_manager_state(3);
    autostart.set_enabled(true);
    EXPECT_TRUE(autostart.enabled());
}

}
}
