#include "tracker/autostart.h"

#include <windows.h>

#include <optional>
#include <span>
#include <vector>

#include "tracker/windows_error.h"

namespace tracker {
namespace {

constexpr const wchar_t* kValueName = L"DesktopTimeTracker";

void check(LSTATUS status, const char* action) {
    if (status != ERROR_SUCCESS) {
        SetLastError(static_cast<DWORD>(status));
        throw_windows_error(action);
    }
}

std::optional<std::vector<BYTE>> read_value(const std::wstring& key, DWORD type) {
    constexpr const char* kAction = "Could not read the Windows startup settings";
    DWORD size = 0;
    const LSTATUS found =
        RegGetValueW(HKEY_CURRENT_USER, key.c_str(), kValueName, type, nullptr, nullptr, &size);
    if (found == ERROR_FILE_NOT_FOUND) {
        return std::nullopt;
    }
    check(found, kAction);
    std::vector<BYTE> data(size);
    check(
        RegGetValueW(HKEY_CURRENT_USER, key.c_str(), kValueName, type, nullptr, data.data(), &size),
        kAction);
    data.resize(size);
    return data;
}

std::vector<BYTE> to_bytes(const std::wstring& text) {
    const std::span bytes(reinterpret_cast<const BYTE*>(text.c_str()),
                          (text.size() + 1) * sizeof(wchar_t));
    return {bytes.begin(), bytes.end()};
}

void delete_value(const std::wstring& key) {
    const LSTATUS status = RegDeleteKeyValueW(HKEY_CURRENT_USER, key.c_str(), kValueName);
    if (status != ERROR_FILE_NOT_FOUND) {
        check(status, "Could not change the Windows startup settings");
    }
}

bool turned_off_in_task_manager(const std::wstring& approval_key) {
    const auto approval = read_value(approval_key, RRF_RT_REG_BINARY);
    return approval && !approval->empty() && approval->front() % 2 != 0;
}

}

Autostart::Autostart(const std::filesystem::path& program, const std::wstring& settings)
    : command_(L"\"" + program.wstring() + L"\""),
      run_key_(settings + LR"(\Run)"),
      approval_key_(settings + LR"(\Explorer\StartupApproved\Run)") {}

bool Autostart::enabled() const {
    return read_value(run_key_, RRF_RT_REG_SZ) == to_bytes(command_) &&
           !turned_off_in_task_manager(approval_key_);
}

void Autostart::set_enabled(bool enabled) const {
    if (!enabled) {
        delete_value(run_key_);
        return;
    }
    const std::vector<BYTE> command = to_bytes(command_);
    check(RegSetKeyValueW(HKEY_CURRENT_USER, run_key_.c_str(), kValueName, REG_SZ, command.data(),
                          static_cast<DWORD>(command.size())),
          "Could not change the Windows startup settings");
    delete_value(approval_key_);
}

}
