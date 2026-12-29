#include "core/website.h"

#include <gtest/gtest.h>

namespace core {
namespace {

TEST(WebsiteTest, RemovesPrivatePartsOfAnAddress) {
    EXPECT_EQ(clean_address("https://Example.com/a/B?token=1#part"), "https://example.com/a/B");
    EXPECT_EQ(clean_address("https://example.com?q=1"), "https://example.com");
    EXPECT_EQ(clean_address("HTTP://ana:secret@example.com:81/a"), "http://example.com:81/a");
}

TEST(WebsiteTest, IgnoresPagesThatAreNotWebsites) {
    for (const std::string_view address :
         {"", "chrome://settings", "file:///C:/a.html", "https:"}) {
        EXPECT_EQ(clean_address(address), "") << address;
        EXPECT_EQ(website_of(address), "") << address;
    }
}

TEST(WebsiteTest, FindsTheSite) {
    EXPECT_EQ(website_of("https://www.Example.com/a"), "example.com");
    EXPECT_EQ(website_of("https://mail.example.com"), "mail.example.com");
}

}
}
