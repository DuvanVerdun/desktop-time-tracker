#include "core/text.h"

#include <gtest/gtest.h>

namespace core {
namespace {

TEST(TextTest, FoldsEnglishAndAccentedLetters) {
    EXPECT_EQ(fold_case("Hello WORLD 1"), "hello world 1");
    EXPECT_EQ(fold_case("CONTRASEÑA ÁÉÍÓÚ"), "contraseña áéíóú");
    EXPECT_EQ(fold_case("3 × 4 ✓ 日本"), "3 × 4 ✓ 日本");
}

}
}
