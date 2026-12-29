#include "core/timeline.h"

#include <algorithm>

namespace core {
namespace {

std::vector<TimeRange> cut_and_join(const TimeRange& range, std::span<const TimeRange> stretches) {
    std::vector<TimeRange> joined;
    for (const TimeRange& stretch : stretches) {
        const auto part = overlap(range, stretch);
        if (!part) {
            continue;
        }
        if (!joined.empty() && part->start <= joined.back().end) {
            joined.back().end = std::max(joined.back().end, part->end);
        } else {
            joined.push_back(*part);
        }
    }
    return joined;
}

void add_split(std::vector<Block>& blocks, const Block& block,
               std::span<const TimeRange> watching) {
    const auto add = [&](TimePoint start, TimePoint end, bool is_watching) {
        if (start < end) {
            Block& part = blocks.emplace_back(block);
            part.range = {.start = start, .end = end};
            part.watching = is_watching;
        }
    };
    TimePoint from = block.range.start;
    const auto first = std::ranges::partition_point(
        watching, [&](const TimeRange& stretch) { return stretch.end <= block.range.start; });
    for (const TimeRange& stretch : std::ranges::subrange(first, watching.end())) {
        const auto part = overlap(block.range, stretch);
        if (!part) {
            break;
        }
        add(from, part->start, false);
        add(part->start, part->end, true);
        from = part->end;
    }
    add(from, block.range.end, false);
}

}

std::vector<Block> build_timeline(const TimeRange& range, std::span<const WindowEntry> windows,
                                  std::span<const TimeRange> afk,
                                  std::span<const TimeRange> watching) {
    const std::vector<TimeRange> away = cut_and_join(range, afk);
    const std::vector<TimeRange> watched = cut_and_join(range, watching);
    std::vector<Block> blocks;
    blocks.reserve(away.size() + windows.size());
    for (const TimeRange& stretch : away) {
        blocks.push_back({.range = stretch, .window = std::nullopt});
    }

    auto first_away = away.begin();
    for (const WindowEntry& entry : windows) {
        auto rest = overlap(range, entry.range);
        while (rest) {
            first_away = std::find_if(first_away, away.end(), [&](const TimeRange& stretch) {
                return stretch.end > rest->start;
            });
            const TimePoint next_away =
                first_away == away.end() ? rest->end : std::min(first_away->start, rest->end);
            if (rest->start < next_away) {
                add_split(blocks,
                          {.range = {.start = rest->start, .end = next_away},
                           .window = entry.window,
                           .entry = entry.id,
                           .chosen_category = entry.chosen_category},
                          watched);
            }
            if (first_away == away.end()) {
                break;
            }
            rest = overlap(*rest, {.start = first_away->end, .end = rest->end});
        }
    }
    std::ranges::sort(blocks, {}, [](const Block& block) { return block.range.start; });
    return blocks;
}

void add_labels(std::span<Block> blocks, std::span<const AwayLabel> labels) {
    for (Block& block : blocks) {
        const auto found = std::ranges::find_if(labels, [&](const AwayLabel& label) {
            return overlap(block.range, label.range).has_value();
        });
        if (!block.window && found != labels.end()) {
            block.label = found->text;
        }
    }
}

}
