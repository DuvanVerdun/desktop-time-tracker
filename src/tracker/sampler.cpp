#include "tracker/sampler.h"

#include <windows.h>

#include <array>
#include <filesystem>
#include <memory>
#include <string>
#include <string_view>

#include "tracker/text.h"
#include "tracker/windows_error.h"

namespace tracker {
namespace {

constexpr DWORD kLongestPath = 32'768;
constexpr std::size_t kLongestTitle = 1024;
constexpr std::wstring_view kStoreAppFrame = L"ApplicationFrameHost.exe";

struct HandleCloser {
    void operator()(HANDLE handle) const { CloseHandle(handle); }
};
using Handle = std::unique_ptr<void, HandleCloser>;

DWORD process_of(HWND window) {
    DWORD process = 0;
    GetWindowThreadProcessId(window, &process);
    return process;
}

std::wstring program_name(DWORD process_id) {
    const Handle process(OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, process_id));
    if (!process) {
        return {};
    }
    std::wstring path(kLongestPath, L'\0');
    DWORD size = kLongestPath;
    if (QueryFullProcessImageNameW(process.get(), 0, path.data(), &size) == FALSE) {
        return {};
    }
    path.resize(size);
    return std::filesystem::path(path).filename().wstring();
}

struct StoreAppSearch {
    DWORD frame_process;
    DWORD app_process;
};

BOOL CALLBACK find_store_app(HWND child, LPARAM parameter) {
    auto* search = reinterpret_cast<StoreAppSearch*>(parameter);
    const DWORD process = process_of(child);
    if (process == search->frame_process) {
        return TRUE;
    }
    search->app_process = process;
    return FALSE;
}

std::wstring app_name(HWND window) {
    const DWORD process = process_of(window);
    std::wstring name = program_name(process);
    if (name == kStoreAppFrame) {
        StoreAppSearch search{.frame_process = process, .app_process = process};
        EnumChildWindows(window, find_store_app, reinterpret_cast<LPARAM>(&search));
        name = program_name(search.app_process);
    }
    return name.empty() ? L"Unknown app" : name;
}

std::wstring window_title(HWND window) {
    std::array<wchar_t, kLongestTitle> title{};
    const int length = GetWindowTextW(window, title.data(), static_cast<int>(title.size()));
    return {title.data(), static_cast<std::size_t>(length)};
}

std::optional<core::Window> active_window() {
    HWND window = GetForegroundWindow();
    if (window == nullptr || process_of(window) == GetCurrentProcessId()) {
        return std::nullopt;
    }
    return core::Window{.app = to_utf8(app_name(window)), .title = to_utf8(window_title(window))};
}

}

std::chrono::milliseconds idle_time(std::uint32_t now, std::uint32_t last_input) {
    constexpr std::uint32_t kNewerInput = 0xFFFF'0000;
    const std::uint32_t idle = now - last_input;
    return std::chrono::milliseconds{idle >= kNewerInput ? 0 : idle};
}

core::Sample take_sample(bool locked) {
    LASTINPUTINFO input{.cbSize = sizeof(LASTINPUTINFO), .dwTime = 0};
    if (GetLastInputInfo(&input) == FALSE) {
        throw_windows_error("Could not read the time of the last input");
    }
    const auto now = static_cast<std::uint32_t>(GetTickCount64());
    return {.at = std::chrono::floor<std::chrono::milliseconds>(std::chrono::system_clock::now()),
            .window = active_window(),
            .idle = idle_time(now, input.dwTime),
            .locked = locked};
}

}
