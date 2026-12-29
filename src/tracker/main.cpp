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
#include "tracker/autostart.h"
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

std::filesystem::path program_path() {
    std::wstring path(kLongestPath, L'\0');
    const DWORD size = GetModuleFileNameW(nullptr, path.data(), kLongestPath);
    path.resize(size);
    return path;
}

void open_timeline(int port) {
    const std::wstring address = L"http://localhost:" + std::to_wstring(port);
    ShellExecuteW(nullptr, L"open", address.c_str(), nullptr, nullptr, SW_SHOWNORMAL);
}

void show_error(const std::wstring& problem, const std::exception& error) {
    const std::wstring message = problem + L"\n\n" + tracker::to_utf16(error.what());
    MessageBoxW(nullptr, message.c_str(), L"Time Tracker", MB_OK | MB_ICONERROR);
}

void set_start_with_windows(const tracker::Autostart& autostart, bool enabled) {
    try {
        autostart.set_enabled(enabled);
    } catch (const std::exception& error) {
        show_error(L"\"Start with Windows\" was not changed.", error);
    }
}

class ComReady {
  public:
    ComReady() {
        const HRESULT result = CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
        if (FAILED(result)) {
            SetLastError(static_cast<DWORD>(HRESULT_CODE(result)));
            tracker::throw_windows_error("Could not prepare Windows components");
        }
    }
    ~ComReady() { CoUninitialize(); }
    ComReady(const ComReady&) = delete;
    ComReady& operator=(const ComReady&) = delete;
    ComReady(ComReady&&) = delete;
    ComReady& operator=(ComReady&&) = delete;
};

void track(HINSTANCE program) {
    const ComReady com;
    const std::filesystem::path folder = data_folder();
    std::filesystem::create_directories(folder);
    db::Database database(folder / "tracker.db");
    core::Controls controls(database.excluded_apps(), database.counts_videos());
    core::Recorder recorder(database, controls);
    const server::Server server(database, controls, program_path().parent_path() / "web");
    const tracker::Autostart autostart(program_path());
    tracker::Tray tray(
        program, controls,
        {.tick = [&recorder](bool locked) { recorder.record(tracker::take_sample(locked)); },
         .open_timeline = [port = server.port()] { open_timeline(port); },
         .starts_with_windows = [&autostart] { return autostart.enabled(); },
         .set_start_with_windows =
             [&autostart](bool enabled) { set_start_with_windows(autostart, enabled); }});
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
        show_error(L"Tracking stopped.", error);
        return 1;
    }
}
