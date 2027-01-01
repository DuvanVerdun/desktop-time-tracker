#include "tracker/folders.h"

#include <windows.h>

#include <shlobj.h>

#include <memory>
#include <string>

#include "tracker/windows_error.h"

namespace tracker {
namespace {

constexpr DWORD kLongestPath = 32'768;

struct TaskMemoryFree {
    void operator()(wchar_t* text) const { CoTaskMemFree(text); }
};

}

std::filesystem::path default_data_folder() {
    wchar_t* path = nullptr;
    const HRESULT result = SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &path);
    const std::unique_ptr<wchar_t, TaskMemoryFree> owner(path);
    check_result(result, "Could not find the app data folder");
    return std::filesystem::path(path) / "DesktopTimeTracker";
}

std::filesystem::path program_path() {
    std::wstring path(kLongestPath, L'\0');
    const DWORD size = GetModuleFileNameW(nullptr, path.data(), kLongestPath);
    if (size == 0 || size == kLongestPath) {
        throw_windows_error("Could not find the folder of the program");
    }
    path.resize(size);
    return path;
}

}
