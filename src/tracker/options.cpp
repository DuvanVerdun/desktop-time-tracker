#include "tracker/options.h"

#include <charconv>
#include <memory>
#include <stdexcept>

#include "tracker/text.h"

namespace tracker {
namespace {

constexpr int kHighestPort = 65'535;

int read_port(const std::wstring& argument) {
    const std::string text = to_utf8(argument);
    const char* end = std::to_address(text.end());
    int port = 0;
    const auto result = std::from_chars(text.data(), end, port);
    if (result.ec != std::errc{} || result.ptr != end || port < 1 || port > kHighestPort) {
        throw std::invalid_argument("The port must be a number from 1 to 65535, not \"" + text +
                                    "\".");
    }
    return port;
}

}

Options read_options(std::span<const std::wstring> arguments, Options defaults) {
    if (!arguments.empty()) {
        defaults.folder = arguments.front();
    }
    if (arguments.size() > 1) {
        defaults.port = read_port(arguments.subspan(1).front());
    }
    return defaults;
}

}
