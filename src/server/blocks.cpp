#include "server/blocks.h"

#include "core/categories.h"

namespace server {

std::vector<core::Block> read_blocks(const db::Database& database, const core::TimeRange& range) {
    const db::Entries& entries = database.entries();
    std::vector<core::Block> blocks = core::build_timeline(
        range, entries.windows(range), entries.afk(range), entries.watching(range));
    core::Categorizer(database.categories().all()).categorize(blocks);
    core::add_labels(blocks, database.edits().away_labels(range));
    return blocks;
}

}
