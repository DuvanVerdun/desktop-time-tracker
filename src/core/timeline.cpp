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

}

std::vector<Block> build_timeline(const TimeRange& range, std::span<const WindowEntry> windows,
                                  std::span<const TimeRange> afk) {
    const std::vector<TimeRange> away = cut_and_join(range, afk);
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
                blocks.push_back(
                    {.range = {.start = rest->start, .end = next_away}, .window = entry.window});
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

}
