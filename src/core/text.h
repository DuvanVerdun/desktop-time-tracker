#pragma once

#include <filesystem>
#include <string>
#include <string_view>

namespace core {

/// Returns UTF-8 text in lowercase, to compare it ignoring case. Covers English and the accented
/// letters of Western Europe, such as `Ñ`.
std::string fold_case(std::string_view text);

/// Returns a path as UTF-8 text.
std::string to_utf8(const std::filesystem::path& path);

/// Orders text ignoring case, for sorted containers.
struct LessIgnoringCase {
    using is_transparent = void;
    bool operator()(std::string_view a, std::string_view b) const;
};

}
