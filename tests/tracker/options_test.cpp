#include "tracker/options.h"

#include <gtest/gtest.h>

#include <stdexcept>
#include <vector>

namespace tracker {
namespace {

Options read(const std::vector<std::wstring>& arguments) {
    return read_options(arguments, {.folder = "data", .port = 5717});
}

TEST(OptionsTest, UsesTheDefaultsForWhatIsMissing) {
    EXPECT_EQ(read({}), (Options{.folder = "data", .port = 5717}));
    EXPECT_EQ(read({L"año"}), (Options{.folder = L"año", .port = 5717}));
    EXPECT_EQ(read({L"test", L"6000"}), (Options{.folder = "test", .port = 6000}));
}

TEST(OptionsTest, RefusesPortsThatCannotBeUsed) {
    for (const wchar_t* port : {L"", L"abc", L"80x", L"0", L"-1", L"65536", L"99999999999"}) {
        EXPECT_THROW(read({L"test", port}), std::invalid_argument);
    }
}

}
}
