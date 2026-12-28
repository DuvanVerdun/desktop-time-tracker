#include "tracker/windows_error.h"

#include <windows.h>

#include <system_error>

namespace tracker {

void throw_windows_error(const char* action) {
    throw std::system_error(static_cast<int>(GetLastError()), std::system_category(), action);
}

}
