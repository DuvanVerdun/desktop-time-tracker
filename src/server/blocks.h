#pragma once

#include <vector>

#include "core/timeline.h"
#include "db/database.h"

namespace server {

/// Reads the timeline of a range, with its categories and labels.
std::vector<core::Block> read_blocks(const db::Database& database, const core::TimeRange& range);

}
