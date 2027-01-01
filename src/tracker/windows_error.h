#pragma once

#include <windows.h>

namespace tracker {

/// Throws a std::system_error that describes the last Windows error.
/// @param action What the program was trying to do.
[[noreturn]] void throw_windows_error(const char* action);

/// Does nothing if a Windows component worked.
/// @param action What the program was trying to do.
/// @throws std::system_error if it failed.
void check_result(HRESULT result, const char* action);

}
