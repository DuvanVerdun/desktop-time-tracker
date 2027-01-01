#pragma once

#include <chrono>
#include <optional>
#include <span>
#include <string>
#include <string_view>
#include <vector>

#include "core/categories.h"
#include "core/timeline.h"

namespace core {

/// Everything that was done in one window title, or a time away with one label.
struct SearchResult {
    /// Nothing for a time away.
    std::optional<Window> window;
    std::string label;

    /// The one of the last use.
    CategoryId category = kOther;
    std::chrono::milliseconds total{0};
    TimeRange last;

    bool operator==(const SearchResult&) const = default;
};

/// What a search found.
struct Found {
    /// The most recent first.
    std::vector<SearchResult> results;

    /// Every stretch of time that matches.
    std::vector<TimeRange> stretches;
};

/// Adds up the part of some stretches that comes after a moment.
std::chrono::milliseconds total_since(TimePoint since, std::span<const TimeRange> stretches);

/// Finds the windows and labels that contain all the words, ignoring case.
/// Windows are searched by the name of the app, the title and the address.
/// @param query Words separated by spaces. Without words, nothing is found.
/// @param windows Sorted by start, without overlaps.
/// @param afk Sorted by start.
Found search(std::string_view query, std::span<const WindowEntry> windows,
             std::span<const TimeRange> afk, std::span<const AwayLabel> labels,
             const Categorizer& categorizer);

}
