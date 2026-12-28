#pragma once

namespace tracker {

/// Throws a std::system_error that describes the last Windows error.
/// @param action What the program was trying to do.
[[noreturn]] void throw_windows_error(const char* action);

}
