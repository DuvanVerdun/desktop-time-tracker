#include "core/totals.h"

#include <algorithm>
#include <map>
#include <utility>

#include "core/website.h"

namespace core {

std::vector<PlaceTotal> total_per_place(std::span<const Block> blocks) {
    std::map<std::pair<std::string, std::string>, std::chrono::milliseconds> sums;
    for (const Block& block : blocks) {
        if (block.window) {
            sums[{block.window->app, website_of(block.window->address)}] +=
                block.range.end - block.range.start;
        }
    }
    std::vector<PlaceTotal> totals;
    totals.reserve(sums.size());
    for (const auto& [place, total] : sums) {
        totals.push_back({.app = place.first, .website = place.second, .total = total});
    }
    std::ranges::stable_sort(totals, std::ranges::greater{}, &PlaceTotal::total);
    return totals;
}

std::vector<CategoryTotal> total_per_category(std::span<const Block> blocks) {
    std::map<CategoryId, std::chrono::milliseconds> sums;
    for (const Block& block : blocks) {
        if (block.window) {
            sums[block.category] += block.range.end - block.range.start;
        }
    }
    std::vector<CategoryTotal> totals;
    totals.reserve(sums.size());
    for (const auto& [category, total] : sums) {
        totals.push_back({.category = category, .total = total});
    }
    std::ranges::stable_sort(totals, std::ranges::greater{}, &CategoryTotal::total);
    return totals;
}

}
