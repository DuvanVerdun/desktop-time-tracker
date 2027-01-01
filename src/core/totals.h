#pragma once

#include <chrono>
#include <span>
#include <string>
#include <vector>

#include "core/categories.h"
#include "core/timeline.h"

namespace core {

/// The active time spent in one app, or in one website of a browser.
struct PlaceTotal {
    std::string app;

    /// Empty for everything that is not a website.
    std::string website;

    /// The one with most of the time.
    CategoryId category = kOther;
    std::chrono::milliseconds total{0};

    bool operator==(const PlaceTotal&) const = default;
};

/// The active time spent in one window title.
struct TitleTotal {
    PlaceTotal place;
    std::string title;

    bool operator==(const TitleTotal&) const = default;
};

/// The active time spent in one category.
struct CategoryTotal {
    CategoryId category = kOther;
    std::chrono::milliseconds total{0};

    bool operator==(const CategoryTotal&) const = default;
};

/// Adds up the time per category, longest first. It counts the same time as `total_per_place`.
std::vector<CategoryTotal> total_per_category(std::span<const Block> blocks);

/// Adds up the time per app and website, longest first. Time away doesn't count, and watching does.
std::vector<PlaceTotal> total_per_place(std::span<const Block> blocks);

/// Adds up the time per window title in each app and website, longest first. Windows without a
/// title are left out.
std::vector<TitleTotal> total_per_title(std::span<const Block> blocks);

/// Adds up all the active time.
std::chrono::milliseconds total_active(std::span<const Block> blocks);

}
