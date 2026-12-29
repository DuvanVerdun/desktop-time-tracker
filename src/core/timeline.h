#pragma once

#include <optional>
#include <span>
#include <string>
#include <vector>

#include "core/entries.h"

namespace core {

/// One block of the timeline. It has no window while the user was AFK.
struct Block {
    TimeRange range;
    std::optional<Window> window;

    /// The user was watching a video in the window without touching the PC.
    bool watching = false;

    /// The category, or 0 for "Other". It is filled in later, by a Categorizer.
    CategoryId category = 0;

    /// The saved entry this block is a part of. Zero while the user was AFK.
    EntryId entry = 0;

    /// The category the user chose for the entry, if any.
    std::optional<CategoryId> chosen_category;

    /// What the user did while AFK, in their words. It is filled in later, by `add_labels`.
    std::string label;

    bool operator==(const Block&) const = default;
};

/// Combines entries into blocks that never overlap, cut to the range, oldest first.
/// AFK time replaces the window that was open during it.
/// @param windows Sorted by start, without overlaps.
/// @param afk Sorted by start.
/// @param watching Sorted by start.
std::vector<Block> build_timeline(const TimeRange& range, std::span<const WindowEntry> windows,
                                  std::span<const TimeRange> afk,
                                  std::span<const TimeRange> watching);

/// Adds the labels to the AFK blocks they overlap.
void add_labels(std::span<Block> blocks, std::span<const AwayLabel> labels);

}
