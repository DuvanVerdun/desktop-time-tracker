#pragma once

#include "core/time_range.h"

namespace core {

/// Returns the time now. Rules never call it: they receive the time, so tests can invent it.
TimePoint current_time();

}
