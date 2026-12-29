#pragma once

#include <chrono>
#include <span>
#include <string>
#include <vector>

#include "core/timeline.h"

namespace core {

/// The active time spent in one app.
struct AppTotal {
    std::string app;
    std::chrono::milliseconds total{0};

    bool operator==(const AppTotal&) const = default;
};

/// Adds up the time per app, longest first. Time away doesn't count, and watching does.
std::vector<AppTotal> total_per_app(std::span<const Block> blocks);

}
