#pragma once

#include <string>
#include <string_view>

namespace core {

/// Removes what can hold private data from a web address: everything after `?` or `#`, and any
/// user name. Returns nothing for pages that are not websites, such as local files.
std::string clean_address(std::string_view address);

/// Returns the site of a cleaned address, such as `github.com`, or nothing if there is none.
std::string website_of(std::string_view address);

}
