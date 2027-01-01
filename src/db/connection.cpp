#include "db/connection.h"

#include <sqlite3.h>

#include "core/text.h"
#include "db/statement.h"

namespace db {

void throw_last_error(sqlite3* connection) { throw DatabaseError(sqlite3_errmsg(connection)); }

ConnectionLock::ConnectionLock(sqlite3* connection) : mutex_(sqlite3_db_mutex(connection)) {
    sqlite3_mutex_enter(mutex_.get());
}

void ConnectionLock::Leaver::operator()(sqlite3_mutex* mutex) const { sqlite3_mutex_leave(mutex); }

void ConnectionCloser::operator()(sqlite3* connection) const { sqlite3_close_v2(connection); }

Connection open_connection(const std::filesystem::path& file) {
    sqlite3* opened = nullptr;
    const int result = sqlite3_open_v2(
        core::to_utf8(file).c_str(), &opened,
        SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX, nullptr);
    Connection connection(opened);
    if (result != SQLITE_OK) {
        throw_last_error(opened);
    }
    execute(opened,
            "PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; "
            "PRAGMA secure_delete = ON;");
    return connection;
}

}
