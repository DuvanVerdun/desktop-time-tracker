#pragma once

#include <chrono>
#include <optional>

namespace core {

/// A moment in UTC, to the millisecond.
using TimePoint = std::chrono::sys_time<std::chrono::milliseconds>;

/// A stretch of time from `start` up to, but not including, `end`.
struct TimeRange {
    TimePoint start;
    TimePoint end;

    bool operator==(const TimeRange&) const = default;
};

/// Every moment there is.
inline constexpr TimeRange kAllTime{.start = TimePoint::min(), .end = TimePoint::max()};

/// Returns how long a range is.
constexpr std::chrono::milliseconds length_of(const TimeRange& range) {
    return range.end - range.start;
}

/// Returns the part two ranges share, or nothing if they don't overlap.
std::optional<TimeRange> overlap(const TimeRange& a, const TimeRange& b);

}
