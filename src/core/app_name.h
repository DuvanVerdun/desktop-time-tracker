#pragma once

#include <string>
#include <string_view>

namespace core {

/// Turns a program such as `Code.exe` into the name people know it by, such as `VS Code`.
std::string app_name(std::string_view program);

}
