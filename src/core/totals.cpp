#include "core/totals.h"

#include <algorithm>
#include <map>
#include <tuple>

#include "core/website.h"

namespace core {
namespace {

/// The app, the website and the title. The title is empty when places are added up.
using Key = std::tuple<std::string, std::string, std::string>;

using CategorySums = std::map<CategoryId, std::chrono::milliseconds>;

PlaceTotal to_place(const Key& key, const CategorySums& sums) {
    PlaceTotal place{.app = std::get<0>(key), .website = std::get<1>(key)};
    std::chrono::milliseconds most{0};
    for (const auto& [category, total] : sums) {
        place.total += total;
        if (total > most) {
            most = total;
            place.category = category;
        }
    }
    return place;
}

}

std::vector<PlaceTotal> total_per_place(std::span<const Block> blocks) {
    std::map<Key, CategorySums> sums;
    for (const Block& block : blocks) {
        if (block.window) {
            sums[{block.window->app, website_of(block.window->address), ""}][block.category] +=
                length_of(block.range);
        }
    }
    std::vector<PlaceTotal> totals;
    totals.reserve(sums.size());
    for (const auto& [key, categories] : sums) {
        totals.push_back(to_place(key, categories));
    }
    std::ranges::stable_sort(totals, std::ranges::greater{}, &PlaceTotal::total);
    return totals;
}

std::vector<CategoryTotal> total_per_category(std::span<const Block> blocks) {
    CategorySums sums;
    for (const Block& block : blocks) {
        if (block.window) {
            sums[block.category] += length_of(block.range);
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

std::vector<TitleTotal> total_per_title(std::span<const Block> blocks) {
    std::map<Key, CategorySums> sums;
    for (const Block& block : blocks) {
        if (block.window && !block.window->title.empty()) {
            const Window& window = *block.window;
            sums[{window.app, website_of(window.address), window.title}][block.category] +=
                length_of(block.range);
        }
    }
    std::vector<TitleTotal> totals;
    totals.reserve(sums.size());
    for (const auto& [key, categories] : sums) {
        totals.push_back({.place = to_place(key, categories), .title = std::get<2>(key)});
    }
    std::ranges::stable_sort(totals, std::ranges::greater{},
                             [](const TitleTotal& title) { return title.place.total; });
    return totals;
}

std::chrono::milliseconds total_active(std::span<const Block> blocks) {
    std::chrono::milliseconds total{0};
    for (const Block& block : blocks) {
        if (block.window) {
            total += length_of(block.range);
        }
    }
    return total;
}

}
