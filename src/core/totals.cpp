#include "core/totals.h"

#include <algorithm>
#include <map>

namespace core {

std::vector<AppTotal> total_per_app(std::span<const Block> blocks) {
    std::map<std::string, std::chrono::milliseconds> sums;
    for (const Block& block : blocks) {
        if (block.window) {
            sums[block.window->app] += block.range.end - block.range.start;
        }
    }
    std::vector<AppTotal> totals;
    totals.reserve(sums.size());
    for (const auto& [app, total] : sums) {
        totals.push_back({.app = app, .total = total});
    }
    std::ranges::stable_sort(totals, std::ranges::greater{}, &AppTotal::total);
    return totals;
}

}
