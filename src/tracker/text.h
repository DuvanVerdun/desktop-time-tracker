#pragma once

#include <string>

namespace tracker {

/// Converts Windows text (UTF-16) to UTF-8. Broken characters become U+FFFD.
std::string to_utf8(const std::wstring& text);

/// Converts UTF-8 to Windows text (UTF-16).
std::wstring to_utf16(const std::string& text);

}
