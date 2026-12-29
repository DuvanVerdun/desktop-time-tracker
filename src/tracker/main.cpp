#include <windows.h>

#include <shellapi.h>
#include <shlobj.h>

#include <chrono>
#include <condition_variable>
#include <exception>
#include <filesystem>
#include <memory>
#include <mutex>
#include <span>
#include <stop_token>
#include <string>
#include <thread>
#include <vector>

#include "core/browser_pages.h"
#include "core/controls.h"
#include "core/recorder.h"
#include "db/backups.h"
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

constexpr std::chrono::minutes kBackupCheck{1};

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

/// What can be chosen when starting the program: `tracker.exe [folder] [port]`.
struct Options {
    std::filesystem::path folder;
    int port = server::Server::kDefaultPort;
};

Options read_options() {
    const std::span raw(__wargv, static_cast<std::size_t>(__argc));
    const std::vector<std::wstring> arguments(raw.begin(), raw.end());
    Options options;
    options.folder =
        arguments.size() > 1 ? std::filesystem::path(arguments.at(1)) : default_data_folder();
    if (arguments.size() > 2) {
        options.port = std::stoi(arguments.at(2));
    }
    return options;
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

/// Makes the backup of each day in the background, even if the program stays open for days.
std::jthread start_daily_backups(db::Backups& backups) {
    return std::jthread([&backups](const std::stop_token& stop) {
        std::mutex mutex;
        std::condition_variable_any wake;
        std::unique_lock lock(mutex);
        while (!stop.stop_requested()) {
            backups.save_daily(
                std::chrono::floor<std::chrono::milliseconds>(std::chrono::system_clock::now()));
            wake.wait_for(lock, stop, kBackupCheck, [] { return false; });
        }
    });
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

void track(HINSTANCE program, const Options& options) {
    const ComReady com;
    std::filesystem::create_directories(options.folder);
    db::Database database(options.folder / "tracker.db");
    core::Controls controls(database.excluded_apps(), database.counts_videos(),
                            database.title_filters());
    core::BrowserPages pages;
    core::Recorder recorder(database, controls);
    db::Backups backups(database, options.folder / "backups");
    const std::jthread daily_backups = start_daily_backups(backups);
    const server::Server server(database, backups, controls, recorder, pages,
                                program_path().parent_path() / "web", options.port);
    const tracker::Autostart autostart(program_path());
    tracker::Tray tray(
        program, controls,
        {.tick =
             [&recorder, &pages](bool locked) {
                 core::Sample sample = tracker::take_sample(locked);
                 pages.complete(sample);
                 recorder.record(sample);
             },
         .open_timeline = [port = server.port()] { open_timeline(port); },
         .starts_with_windows = [&autostart] { return autostart.enabled(); },
         .set_start_with_windows =
             [&autostart](bool enabled) { set_start_with_windows(autostart, enabled); }});
    tray.run();
    recorder.finish();
}

}

int WINAPI wWinMain(_In_ HINSTANCE program, _In_opt_ HINSTANCE, _In_ PWSTR, _In_ int) {
    try {
        const Options options = read_options();
        const std::wstring name = kSingleInstance + std::to_wstring(options.port);
        const std::unique_ptr<void, HandleCloser> instance(
            CreateMutexW(nullptr, FALSE, name.c_str()));
        if (GetLastError() == ERROR_ALREADY_EXISTS) {
            return 0;
        }
        track(program, options);
        return 0;
    } catch (const std::exception& error) {
        show_error(L"Tracking stopped.", error);
        return 1;
    }
}
