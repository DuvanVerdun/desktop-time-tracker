#pragma once

#include <windows.h>

#include <memory>

namespace tracker {

/// Closes a Windows handle when nobody owns it anymore.
struct HandleCloser {
    void operator()(HANDLE handle) const { CloseHandle(handle); }
};

/// Something Windows gave us that must be closed.
using Handle = std::unique_ptr<void, HandleCloser>;

}
