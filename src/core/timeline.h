#pragma once

#include <optional>
#include <span>
#include <vector>

#include "core/entries.h"

namespace core {

/// One block of the timeline. It has no window while the user was AFK.
struct Block {
    TimeRange range;
    std::optional<Window> window;

    bool operator==(const Block&) const = default;
};

/// Combines entries into blocks that never overlap, cut to the range, oldest first.
/// AFK time replaces the window that was open during it.
/// @param windows Sorted by start, without overlaps.
/// @param afk Sorted by start.
std::vector<Block> build_timeline(const TimeRange& range, std::span<const WindowEntry> windows,
                                  std::span<const TimeRange> afk);

}
