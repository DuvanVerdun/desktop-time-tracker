#pragma once

#include <filesystem>
#include <string>

namespace tracker {

/// The registry folder where Windows keeps the programs that open at sign-in.
inline constexpr const wchar_t* kWindowsSettings = LR"(Software\Microsoft\Windows\CurrentVersion)";

/// Whether the program opens when the user signs in to Windows.
class Autostart {
  public:
    /// @param settings Registry folder of the current user. Tests use their own.
    explicit Autostart(const std::filesystem::path& program,
                       const std::wstring& settings = kWindowsSettings);

    /// False if the program moved, or if the user turned it off in Task Manager.
    /// @throws std::system_error if the registry cannot be read.
    [[nodiscard]] bool enabled() const;

    /// Turning it on also undoes a "Disabled" set in Task Manager.
    /// @throws std::system_error if the registry cannot be changed.
    void set_enabled(bool enabled) const;

  private:
    std::wstring command_;
    std::wstring run_key_;
    std::wstring approval_key_;
};

}
