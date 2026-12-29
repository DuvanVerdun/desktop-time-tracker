#pragma once

#include <chrono>
#include <span>
#include <string>
#include <vector>

#include "core/timeline.h"

namespace core {

/// The active time spent in one app, or in one website of a browser.
struct PlaceTotal {
    std::string app;

    /// Empty for everything that is not a website.
    std::string website;
    std::chrono::milliseconds total{0};

    bool operator==(const PlaceTotal&) const = default;
};

/// Adds up the time per app and website, longest first. Time away doesn't count, and watching does.
std::vector<PlaceTotal> total_per_place(std::span<const Block> blocks);

}
