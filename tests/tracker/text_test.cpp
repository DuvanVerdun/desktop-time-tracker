#include "tracker/text.h"

#include <gtest/gtest.h>

namespace tracker {
namespace {

TEST(TextTest, ConvertsBothWays) {
    EXPECT_EQ(to_utf8(L"Añoranza ✓"), "Añoranza ✓");
    EXPECT_EQ(to_utf16("Añoranza ✓"), L"Añoranza ✓");
    EXPECT_EQ(to_utf8(L""), "");
}

TEST(TextTest, ReplacesBrokenCharacters) {
    const std::wstring half_an_emoji(1, static_cast<wchar_t>(0xD83D));
    EXPECT_EQ(to_utf8(half_an_emoji), "\xEF\xBF\xBD");
}

}
}
