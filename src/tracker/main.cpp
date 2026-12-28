#include <windows.h>

#include <shellapi.h>
#include <shlobj.h>

#include <exception>
#include <filesystem>
#include <memory>
#include <span>
#include <string>

#include "core/controls.h"
#include "core/recorder.h"
#include "db/database.h"
#include "server/server.h"
#include "tracker/sampler.h"
#include "tracker/text.h"
#include "tracker/tray.h"
#include "tracker/windows_error.h"

namespace {

constexpr const wchar_t* kSingleInstance = L"Local\\DesktopTimeTracker";

constexpr DWORD kLongestPath = 32'768;

struct HandleCloser {
    void operator()(HANDLE handle) const { CloseHandle(handle); }
};

struct TaskMemoryFree {
    void operator()(wchar_t* text) const { CoTaskMemFree(text); }
};

std::filesystem::path default_data_folder() {
    wchar_t* path = nullptr;
    const HRESULT result = SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &path);
    const std::unique_ptr<wchar_t, TaskMemoryFree> owner(path);
    if (FAILED(result)) {
        SetLastError(static_cast<DWORD>(HRESULT_CODE(result)));
        tracker::throw_windows_error("Could not find the app data folder");
    }
    return std::filesystem::path(path) / "DesktopTimeTracker";
}

std::filesystem::path data_folder() {
    const std::span arguments(__wargv, static_cast<std::size_t>(__argc));
    return arguments.size() > 1 ? std::filesystem::path(arguments.back()) : default_data_folder();
}

std::filesystem::path program_folder() {
    std::wstring path(kLongestPath, L'\0');
    const DWORD size = GetModuleFileNameW(nullptr, path.data(), kLongestPath);
    path.resize(size);
    return std::filesystem::path(path).parent_path();
}

void open_timeline(int port) {
    const std::wstring address = L"http://localhost:" + std::to_wstring(port);
    ShellExecuteW(nullptr, L"open", address.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
}

void track(HINSTANCE program) {
    const std::filesystem::path folder = data_folder();
    std::filesystem::create_directories(folder);
    db::Database database(folder / "tracker.db");
    core::Controls controls(database.excluded_apps());
    core::Recorder recorder(database, controls);
    const server::Server server(database, controls, program_folder() / "web");
    tracker::Tray tray(
        program, controls,
        {.tick = [&recorder](bool locked) { recorder.record(tracker::take_sample(locked)); },
         .open_timeline = [port = server.port()] { open_timeline(port); }});
    tray.run();
    recorder.finish();
}

}

int WINAPI wWinMain(_In_ HINSTANCE program, _In_opt_ HINSTANCE, _In_ PWSTR, _In_ int) {
    const std::unique_ptr<void, HandleCloser> instance(
        CreateMutexW(nullptr, FALSE, kSingleInstance));
    if (GetLastError() == ERROR_ALREADY_EXISTS) {
        return 0;
    }
    try {
        track(program);
        return 0;
    } catch (const std::exception& error) {
        const std::wstring message = L"Tracking stopped.\n\n" + tracker::to_utf16(error.what());
        MessageBoxW(nullptr, message.c_str(), L"Time Tracker", MB_OK | MB_ICONERROR);
        return 1;
    }
}
