#include <windows.h>

#include <shellapi.h>

#include <exception>
#include <filesystem>
#include <span>
#include <string>
#include <vector>

#include "core/browser_pages.h"
#include "core/controls.h"
#include "core/recorder.h"
#include "db/backups.h"
#include "db/database.h"
#include "server/server.h"
#include "tracker/autostart.h"
#include "tracker/com.h"
#include "tracker/daily_backups.h"
#include "tracker/folders.h"
#include "tracker/handle.h"
#include "tracker/options.h"
#include "tracker/sampler.h"
#include "tracker/text.h"
#include "tracker/tray.h"
#include "tracker/windows_error.h"

namespace {

constexpr const wchar_t* kSingleInstance = L"Local\\DesktopTimeTracker";

/// `ShellExecuteW` returns more than this when it worked.
constexpr INT_PTR kShellFailure = 32;

tracker::Options read_command_line() {
    const std::span raw(__wargv, static_cast<std::size_t>(__argc));
    const std::vector<std::wstring> arguments(raw.begin() + 1, raw.end());
    return tracker::read_options(arguments, {.folder = tracker::default_data_folder(),
                                             .port = server::Server::kDefaultPort});
}

void show_error(const std::wstring& problem, const std::exception& error) {
    const std::wstring message = problem + L"\n\n" + tracker::to_utf16(error.what());
    MessageBoxW(nullptr, message.c_str(), L"TimeWindow", MB_OK | MB_ICONERROR);
}

void open_timeline(int port) {
    const std::wstring address = L"http://localhost:" + std::to_wstring(port);
    const auto result = reinterpret_cast<INT_PTR>(
        ShellExecuteW(nullptr, L"open", address.c_str(), nullptr, nullptr, SW_SHOWNORMAL));
    if (result <= kShellFailure) {
        const std::wstring message = L"The browser did not open. Go to " + address;
        MessageBoxW(nullptr, message.c_str(), L"TimeWindow", MB_OK | MB_ICONERROR);
    }
}

bool starts_with_windows(const tracker::Autostart& autostart) {
    try {
        return autostart.enabled();
    } catch (const std::exception& error) {
        show_error(L"\"Start with Windows\" could not be read.", error);
        return false;
    }
}

void set_start_with_windows(const tracker::Autostart& autostart, bool enabled) {
    try {
        autostart.set_enabled(enabled);
    } catch (const std::exception& error) {
        show_error(L"\"Start with Windows\" was not changed.", error);
    }
}

void track(HINSTANCE program, const tracker::Options& options) {
    const tracker::ComReady com;
    std::filesystem::create_directories(options.folder);
    db::Database database(options.folder / "tracker.db");
    core::Controls controls(database.settings().excluded_apps(),
                            database.settings().counts_videos(),
                            database.settings().title_filters());
    core::BrowserPages pages;
    core::Recorder recorder(database.entries(), controls);
    db::Backups backups(database, options.folder / "backups");
    const std::jthread daily_backups = tracker::start_daily_backups(backups);
    const std::filesystem::path file = tracker::program_path();
    const server::Server server(database, backups, controls, recorder, pages,
                                file.parent_path() / "web", options.port);
    const tracker::Autostart autostart(file);
    tracker::Tray tray(
        program, controls,
        {.tick =
             [&recorder, &pages](bool locked) {
                 core::Sample sample = tracker::take_sample(locked);
                 pages.complete(sample);
                 recorder.record(sample);
             },
         .open_timeline = [port = server.port()] { open_timeline(port); },
         .starts_with_windows = [&autostart] { return starts_with_windows(autostart); },
         .set_start_with_windows =
             [&autostart](bool enabled) { set_start_with_windows(autostart, enabled); }});
    tray.run();
    recorder.finish();
}

}

int WINAPI wWinMain(_In_ HINSTANCE program, _In_opt_ HINSTANCE, _In_ PWSTR, _In_ int) {
    try {
        const tracker::Options options = read_command_line();
        const std::wstring name = kSingleInstance + std::to_wstring(options.port);
        const tracker::Handle instance(CreateMutexW(nullptr, FALSE, name.c_str()));
        if (!instance) {
            tracker::throw_windows_error("Could not check if the program is already open");
        }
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
