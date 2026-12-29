#include "server/export.h"

#include <gtest/gtest.h>

#include <nlohmann/json.hpp>

namespace server {
namespace {

core::TimeRange range(int start, int end) {
    return {.start = core::TimePoint{std::chrono::milliseconds{start}},
            .end = core::TimePoint{std::chrono::milliseconds{end}}};
}

class ExportTest : public testing::Test {
  protected:
    std::vector<core::Category> categories{{.id = 1, .name = "Work", .rules = {}}};
    std::vector<core::Block> blocks{
        {.range = range(0, 61'000),
         .window = core::Window{.app = "chrome.exe",
                                .title = R"(=1+1 "ñ"; a)",
                                .address = "https://example.com/a"},
         .category = 1},
        {.range = range(61'000, 90'400), .window = std::nullopt, .label = "Lunch"}};
};

TEST_F(ExportTest, WritesATableThatExcelCanOpen) {
    EXPECT_EQ(
        to_csv(blocks, categories, *std::chrono::locate_zone("Etc/UTC"), ';'),
        "\xEF\xBB\xBF"
        R"("Start";"End";"Seconds";"Activity";"Category";"App";"Title";"Website";"Address";"Label"
"1970-01-01 00:00:00";"1970-01-01 00:01:01";"61";"Active";"Work";"Chrome";"'=1+1 ""ñ""; a";"example.com";"https://example.com/a";""
"1970-01-01 00:01:01";"1970-01-01 00:01:30";"29";"Away";"";"";"";"";"";"Lunch"
)");
}

TEST_F(ExportTest, WritesJson) {
    EXPECT_EQ(nlohmann::json::parse(to_json_file(blocks, categories)), nlohmann::json::parse(R"([
        {"start": "1970-01-01T00:00:00.000Z", "end": "1970-01-01T00:01:01.000Z",
         "activity": "Active", "category": "Work", "app": "Chrome", "program": "chrome.exe",
         "title": "=1+1 \"ñ\"; a", "website": "example.com", "address": "https://example.com/a"},
        {"start": "1970-01-01T00:01:01.000Z", "end": "1970-01-01T00:01:30.400Z",
         "activity": "Away", "label": "Lunch"}
    ])"));
}

}
}
