#include "tracker/tray.h"

#include <shellapi.h>
#include <wtsapi32.h>

#include <string_view>
#include <utility>

#include "tracker/windows_error.h"

namespace tracker {
namespace {

constexpr const wchar_t* kWindowClass = L"DesktopTimeTrackerTray";
constexpr const wchar_t* kName = L"TimeWindow " TRACKER_VERSION;
constexpr const wchar_t* kPausedName = L"TimeWindow " TRACKER_VERSION L" (paused)";
constexpr UINT kIconMessage = WM_APP;
constexpr UINT kIconId = 1;
constexpr UINT_PTR kTimer = 1;
constexpr UINT kTickMs = 1000;

constexpr int kTogglePause = 1;
constexpr int kExit = 2;
constexpr int kOpenTimeline = 3;
constexpr int kStartWithWindows = 4;

struct MenuDestroyer {
    void operator()(HMENU menu) const { DestroyMenu(menu); }
};

}

Tray::Tray(HINSTANCE program, core::Controls& controls, Actions actions)
    : controls_(&controls),
      actions_(std::move(actions)),
      icon_(LoadIconW(program, L"tracker")),
      taskbar_created_(RegisterWindowMessageW(L"TaskbarCreated")) {
    WNDCLASSW window_class{};
    window_class.lpfnWndProc = on_message;
    window_class.hInstance = program;
    window_class.lpszClassName = kWindowClass;
    if (RegisterClassW(&window_class) == 0) {
        throw_windows_error("Could not register the tray window");
    }
    window_.reset(
        CreateWindowExW(0, kWindowClass, kName, 0, 0, 0, 0, 0, nullptr, nullptr, program, nullptr));
    if (!window_) {
        throw_windows_error("Could not create the tray window");
    }
    SetWindowLongPtrW(window_.get(), GWLP_USERDATA, reinterpret_cast<LONG_PTR>(this));
    if (WTSRegisterSessionNotification(window_.get(), NOTIFY_FOR_THIS_SESSION) == FALSE) {
        throw_windows_error("Could not watch for the screen lock");
    }
    if (SetTimer(window_.get(), kTimer, kTickMs, nullptr) == 0) {
        throw_windows_error("Could not start the timer");
    }
    show_icon(NIM_ADD);
}

Tray::~Tray() {
    show_icon(NIM_DELETE);
    WTSUnRegisterSessionNotification(window_.get());
}

void Tray::run() {
    MSG message{};
    while (GetMessageW(&message, nullptr, 0, 0) > 0) {
        TranslateMessage(&message);
        DispatchMessageW(&message);
    }
    if (error_) {
        std::rethrow_exception(error_);
    }
}

LRESULT CALLBACK Tray::on_message(HWND window, UINT message, WPARAM first, LPARAM second) {
    auto* tray = reinterpret_cast<Tray*>(GetWindowLongPtrW(window, GWLP_USERDATA));
    if (tray == nullptr) {
        return DefWindowProcW(window, message, first, second);
    }
    try {
        return tray->handle(message, first, second);
    } catch (...) {
        tray->error_ = std::current_exception();
        PostQuitMessage(1);
        return 0;
    }
}

LRESULT Tray::handle(UINT message, WPARAM first, LPARAM second) {
    if (message == taskbar_created_) {
        show_icon(NIM_ADD);
        return 0;
    }
    switch (message) {
        case WM_TIMER:
            if (shown_paused_ != controls_->paused()) {
                show_icon(NIM_MODIFY);
            }
            if (!error_) {
                actions_.tick(locked_);
            }
            return 0;
        case WM_WTSSESSION_CHANGE:
            if (first == WTS_SESSION_LOCK || first == WTS_SESSION_UNLOCK) {
                locked_ = first == WTS_SESSION_LOCK;
            }
            return 0;
        case kIconMessage:
            if (second == WM_LBUTTONUP) {
                actions_.open_timeline();
            } else if (second == WM_RBUTTONUP) {
                show_menu();
            }
            return 0;
        case WM_ENDSESSION:
            if (first != FALSE) {
                PostQuitMessage(0);
            }
            return 0;
        case WM_CLOSE:
            PostQuitMessage(0);
            return 0;
        default:
            return DefWindowProcW(window_.get(), message, first, second);
    }
}

void Tray::show_icon(DWORD change) {
    shown_paused_ = controls_->paused();
    NOTIFYICONDATAW data{};
    data.cbSize = sizeof(data);
    data.hWnd = window_.get();
    data.uID = kIconId;
    data.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP;
    data.uCallbackMessage = kIconMessage;
    data.hIcon = icon_;
    const std::wstring_view tip = shown_paused_ ? kPausedName : kName;
    tip.copy(std::data(data.szTip), std::size(data.szTip) - 1);
    Shell_NotifyIconW(change, &data);
}

void Tray::show_menu() {
    const std::unique_ptr<std::remove_pointer_t<HMENU>, MenuDestroyer> menu(CreatePopupMenu());
    AppendMenuW(menu.get(), MF_STRING, kOpenTimeline, L"Open TimeWindow");
    AppendMenuW(menu.get(), MF_STRING, kTogglePause,
                controls_->paused() ? L"Resume tracking" : L"Pause tracking");
    AppendMenuW(menu.get(), MF_SEPARATOR, 0, nullptr);
    const bool starts_with_windows = actions_.starts_with_windows();
    AppendMenuW(menu.get(), starts_with_windows ? MF_CHECKED : MF_UNCHECKED, kStartWithWindows,
                L"Start with Windows");
    AppendMenuW(menu.get(), MF_STRING, kExit, L"Exit");

    POINT cursor{};
    GetCursorPos(&cursor);
    SetForegroundWindow(window_.get());
    const int command = TrackPopupMenu(menu.get(), TPM_RETURNCMD | TPM_NONOTIFY, cursor.x, cursor.y,
                                       0, window_.get(), nullptr);
    if (command == kOpenTimeline) {
        actions_.open_timeline();
    } else if (command == kTogglePause) {
        controls_->set_paused(!controls_->paused());
        show_icon(NIM_MODIFY);
    } else if (command == kStartWithWindows) {
        actions_.set_start_with_windows(!starts_with_windows);
    } else if (command == kExit) {
        PostQuitMessage(0);
    }
}

}
