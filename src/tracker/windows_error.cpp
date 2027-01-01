#include "tracker/windows_error.h"

#include <system_error>

namespace tracker {

void throw_windows_error(const char* action) {
    throw std::system_error(static_cast<int>(GetLastError()), std::system_category(), action);
}

void check_result(HRESULT result, const char* action) {
    if (FAILED(result)) {
        throw std::system_error(static_cast<int>(result), std::system_category(), action);
    }
}

}
