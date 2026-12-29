#pragma once

#include <cstdint>

#include "core/recorder.h"

namespace tracker {

/// Returns the time since the last input, from two 32-bit counters in milliseconds.
/// Handles the counters restarting, and input that is slightly newer than `now`.
std::chrono::milliseconds idle_time(std::uint32_t now, std::uint32_t last_input);

/// Asks Windows which window is active, when the last input was and whether a video is playing.
/// COM must be ready on this thread.
core::Sample take_sample(bool locked);

}
