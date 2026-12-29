#pragma once

#include <stdexcept>
#include <vector>

#include "core/entries.h"

namespace activitywatch {

/// Thrown when ActivityWatch can't be reached or its answer can't be read.
class ReadError : public std::runtime_error {
  public:
    using std::runtime_error::runtime_error;
};

/// What ActivityWatch recorded, sorted by start and without overlaps between windows.
struct History {
    std::vector<core::WindowEntry> windows;
    std::vector<core::TimeRange> afk;
};

/// The port of ActivityWatch on this PC, unless the user changed it.
constexpr int kDefaultPort = 5600;

/// Asks the ActivityWatch that is running on this PC for its apps, titles and time away.
/// @throws ReadError if ActivityWatch is not running or answers something else.
History read_history(const core::TimeRange& range, int port = kDefaultPort);

}
