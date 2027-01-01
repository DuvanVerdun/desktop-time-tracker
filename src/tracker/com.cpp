#include "tracker/com.h"

#include <windows.h>

#include <objbase.h>

#include "tracker/windows_error.h"

namespace tracker {

ComReady::ComReady() {
    check_result(CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED),
                 "Could not prepare Windows components");
}

ComReady::~ComReady() { CoUninitialize(); }

}
