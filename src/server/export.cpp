#include "server/export.h"

#include <algorithm>
#include <array>
#include <format>
#include <nlohmann/json.hpp>
#include <string_view>

#include "core/app_name.h"
#include "core/website.h"

namespace server {
namespace {

using std::chrono::seconds;

/// Makes Excel read the file as UTF-8.
constexpr std::string_view kByteOrderMark = "\xEF\xBB\xBF";

/// Excel would run a cell that starts with one of these as a formula.
constexpr std::string_view kFormulaStarts = "=+-@\t\r";

std::string category_name(std::span<const core::Category> categories, core::CategoryId id) {
    const auto found = std::ranges::find(categories, id, &core::Category::id);
    return found == categories.end() ? "Other" : found->name;
}

std::string activity_of(const core::Block& block) {
    if (!block.window) {
        return "Away";
    }
    return block.watching ? "Watching" : "Active";
}

std::string to_cell(std::string_view text) {
    std::string cell = "\"";
    if (!text.empty() && kFormulaStarts.find(text.front()) != std::string_view::npos) {
        cell += '\'';
    }
    for (const char letter : text) {
        cell += letter;
        if (letter == '"') {
            cell += '"';
        }
    }
    return cell + '"';
}

void add_row(std::string& table, std::span<const std::string> cells, char separator) {
    for (const std::string& cell : cells) {
        table += to_cell(cell);
        table += &cell == &cells.back() ? '\n' : separator;
    }
}

}

std::string to_csv(std::span<const core::Block> blocks, std::span<const core::Category> categories,
                   const std::chrono::time_zone& zone, char separator) {
    const auto write_time = [&](core::TimePoint time) {
        return std::format("{:%F %T}", zone.to_local(std::chrono::floor<seconds>(time)));
    };
    std::string table(kByteOrderMark);
    add_row(table,
            std::to_array<std::string>({"Start", "End", "Seconds", "Activity", "Category", "App",
                                        "Title", "Website", "Address", "Label"}),
            separator);
    for (const core::Block& block : blocks) {
        const core::Window window = block.window.value_or(core::Window{});
        const auto length = std::chrono::round<seconds>(block.range.end - block.range.start);
        add_row(table,
                std::array{write_time(block.range.start), write_time(block.range.end),
                           std::to_string(length.count()), activity_of(block),
                           block.window ? category_name(categories, block.category) : "",
                           block.window ? core::app_name(window.app) : "", window.title,
                           core::website_of(window.address), window.address, block.label},
                separator);
    }
    return table;
}

std::string to_json_file(std::span<const core::Block> blocks,
                         std::span<const core::Category> categories) {
    const auto write_time = [](core::TimePoint time) { return std::format("{:%FT%TZ}", time); };
    nlohmann::ordered_json list = nlohmann::ordered_json::array();
    for (const core::Block& block : blocks) {
        nlohmann::ordered_json item{{"start", write_time(block.range.start)},
                                    {"end", write_time(block.range.end)},
                                    {"activity", activity_of(block)}};
        if (block.window) {
            item.emplace("category", category_name(categories, block.category));
            item.emplace("app", core::app_name(block.window->app));
            item.emplace("program", block.window->app);
            item.emplace("title", block.window->title);
            item.emplace("website", core::website_of(block.window->address));
            item.emplace("address", block.window->address);
        } else {
            item.emplace("label", block.label);
        }
        list.push_back(std::move(item));
    }
    return list.dump(2, ' ', false, nlohmann::json::error_handler_t::replace);
}

}
