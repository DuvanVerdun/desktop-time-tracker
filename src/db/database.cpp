#include "db/database.h"

#include <sqlite3.h>

#include <memory>

#include "core/text.h"
#include "db/schema.h"
#include "db/statement.h"

namespace db {
namespace {

struct CopyCloser {
    void operator()(sqlite3_backup* copy) const { sqlite3_backup_finish(copy); }
};

Connection open_upgraded(const std::filesystem::path& file) {
    Connection connection = open_connection(file);
    upgrade(connection.get());
    return connection;
}

}

Database::Database(const std::filesystem::path& file)
    : connection_(open_upgraded(file)),
      entries_(connection_.get()),
      edits_(connection_.get()),
      settings_(connection_.get()),
      categories_(connection_.get()) {}

void Database::copy_to(const std::filesystem::path& file) const {
    Statement(connection_.get(), "VACUUM INTO ?").bind(core::to_utf8(file)).step();
}

void Database::replace_with(const std::filesystem::path& file) {
    const Database source(file);
    const ConnectionLock alone(connection_.get());
    std::unique_ptr<sqlite3_backup, CopyCloser> copy(
        sqlite3_backup_init(connection_.get(), "main", source.connection_.get(), "main"));
    if (!copy) {
        throw_last_error(connection_.get());
    }
    const int result = sqlite3_backup_step(copy.get(), -1);
    copy.reset();
    if (result != SQLITE_DONE) {
        throw_last_error(connection_.get());
    }
}

}
