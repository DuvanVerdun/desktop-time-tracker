#include "core/website.h"

#include <algorithm>
#include <array>

#include "core/text.h"

namespace core {
namespace {

constexpr std::array<std::string_view, 2> kSchemes{"https://", "http://"};
constexpr std::string_view kCommonStart = "www.";

struct Parts {
    std::string_view scheme;
    std::string_view host;
    std::string_view path;
};

Parts split(std::string_view address) {
    const std::string folded = fold_case(address);
    const auto scheme = std::ranges::find_if(
        kSchemes, [&](std::string_view start) { return folded.starts_with(start); });
    if (scheme == kSchemes.end()) {
        return {};
    }
    const std::string_view rest = address.substr(scheme->size());
    const std::size_t end = std::min(rest.find_first_of("/?#"), rest.size());
    const std::string_view authority = rest.substr(0, end);
    const std::string_view path = rest.substr(end);
    return {.scheme = *scheme,
            .host = authority.substr(authority.rfind('@') + 1),
            .path = path.substr(0, path.find_first_of("?#"))};
}

}

std::string clean_address(std::string_view address) {
    const Parts parts = split(address);
    if (parts.host.empty()) {
        return {};
    }
    return std::string(parts.scheme) + fold_case(parts.host) + std::string(parts.path);
}

std::string website_of(std::string_view address) {
    const std::string host = fold_case(split(address).host);
    return host.starts_with(kCommonStart) ? host.substr(kCommonStart.size()) : host;
}

}
