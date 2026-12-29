#pragma once

#include <chrono>
#include <span>
#include <string>

#include "core/categories.h"
#include "core/timeline.h"

namespace server {

/// Writes blocks as a table that Excel opens directly, with local times.
/// @param separator What Excel expects between columns. It depends on the language of Windows.
std::string to_csv(std::span<const core::Block> blocks, std::span<const core::Category> categories,
                   const std::chrono::time_zone& zone, char separator);

/// Writes blocks as a JSON list, with times in UTC.
std::string to_json_file(std::span<const core::Block> blocks,
                         std::span<const core::Category> categories);

}
