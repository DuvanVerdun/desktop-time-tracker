#pragma once

#include <windows.h>

#include <exception>
#include <functional>
#include <memory>

#include "core/controls.h"

namespace tracker {

/// The tray icon and its menu. It also keeps the program running.
class Tray {
  public:
    /// What the tray asks the rest of the program to do.
    struct Actions {
        /// Runs once per second.
        std::function<void(bool locked)> tick;

        /// Shows the timeline to the user.
        std::function<void()> open_timeline;

        /// Tells whether the program opens with Windows.
        std::function<bool()> starts_with_windows;

        /// Makes the program open with Windows, or stops it.
        std::function<void(bool enabled)> set_start_with_windows;
    };

    /// The controls must outlive the tray.
    /// @throws std::system_error if Windows refuses to create its window or timer.
    Tray(HINSTANCE program, core::Controls& controls, Actions actions);
    ~Tray();
    Tray(const Tray&) = delete;
    Tray& operator=(const Tray&) = delete;
    Tray(Tray&&) = delete;
    Tray& operator=(Tray&&) = delete;

    /// Handles events until the user exits. Errors from the actions come out here.
    void run();

  private:
    struct WindowDestroyer {
        void operator()(HWND window) const { DestroyWindow(window); }
    };

    static LRESULT CALLBACK on_message(HWND window, UINT message, WPARAM first, LPARAM second);
    LRESULT handle(UINT message, WPARAM first, LPARAM second);
    void show_icon(DWORD change);
    void show_menu();

    core::Controls* controls_;
    Actions actions_;
    HICON icon_;
    UINT taskbar_created_;
    std::unique_ptr<std::remove_pointer_t<HWND>, WindowDestroyer> window_;
    bool shown_paused_ = false;
    bool locked_ = false;
    std::exception_ptr error_;
};

}
