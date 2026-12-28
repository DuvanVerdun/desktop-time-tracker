#include "core/time_range.h"

#include <algorithm>

namespace core {

std::optional<TimeRange> overlap(const TimeRange& a, const TimeRange& b) {
    const TimeRange shared{.start = std::max(a.start, b.start), .end = std::min(a.end, b.end)};
    if (shared.start >= shared.end) {
        return std::nullopt;
    }
    return shared;
}

}
