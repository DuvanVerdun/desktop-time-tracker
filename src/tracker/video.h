#pragma once

#include <string>

namespace tracker {

/// Tells whether a program is playing a video with sound. COM must be ready on this thread.
/// A video keeps the screen on, and music alone does not.
/// @param program File name, such as `player.exe`.
/// @throws std::runtime_error if Windows cannot tell whether the screen is kept on.
bool is_playing_video(const std::wstring& program);

}
