#pragma once

#include <windows.h>

#include <string>

namespace tracker {

/// Returns the file name of a running program, or nothing if Windows refuses to tell.
std::wstring program_name(DWORD process_id);

}
