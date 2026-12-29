#pragma once

#include <chrono>
#include <optional>
#include <span>
#include <string>
#include <string_view>
#include <vector>

#include "core/timeline.h"

namespace core {

/// Everything that was done in one window title, or a time away with one label.
struct SearchResult {
    /// Nothing for a time away.
    std::optional<Window> window;
    std::string label;
    std::chrono::milliseconds total{0};
    TimeRange last;

    bool operator==(const SearchResult&) const = default;
};

/// Finds the windows and labels that contain all the words, ignoring case, most recent first.
/// Windows are searched by the name of the app, the title and the address.
/// @param query Words separated by spaces. Without words, nothing is found.
/// @param windows Sorted by start, without overlaps.
/// @param afk Sorted by start.
std::vector<SearchResult> search(std::string_view query, std::span<const WindowEntry> windows,
                                 std::span<const TimeRange> afk, std::span<const AwayLabel> labels);

}
