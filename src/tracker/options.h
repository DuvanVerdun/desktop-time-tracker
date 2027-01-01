#pragma once

#include <filesystem>
#include <span>
#include <string>

namespace tracker {

/// What can be chosen when starting the program: `tracker.exe [folder] [port]`.
struct Options {
    std::filesystem::path folder;
    int port = 0;

    bool operator==(const Options&) const = default;
};

/// Reads what was written after the name of the program.
/// @param defaults What to use for everything that was not written.
/// @throws std::invalid_argument if the port is not a number that can be used.
Options read_options(std::span<const std::wstring> arguments, Options defaults);

}
