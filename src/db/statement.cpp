#include "db/statement.h"

#include <sqlite3.h>

namespace db {

void throw_last_error(sqlite3* connection) { throw DatabaseError(sqlite3_errmsg(connection)); }

void execute(sqlite3* connection, const char* sql) {
    if (sqlite3_exec(connection, sql, nullptr, nullptr, nullptr) != SQLITE_OK) {
        throw_last_error(connection);
    }
}

ConnectionLock::ConnectionLock(sqlite3* connection) : mutex_(sqlite3_db_mutex(connection)) {
    sqlite3_mutex_enter(mutex_.get());
}

void ConnectionLock::Leaver::operator()(sqlite3_mutex* mutex) const { sqlite3_mutex_leave(mutex); }

Transaction::Transaction(sqlite3* connection) : connection_(connection), lock_(connection) {
    execute(connection_, "BEGIN IMMEDIATE");
}

Transaction::~Transaction() {
    if (open_) {
        sqlite3_exec(connection_, "ROLLBACK", nullptr, nullptr, nullptr);
    }
}

void Transaction::commit() {
    execute(connection_, "COMMIT");
    open_ = false;
}

void Statement::Finalizer::operator()(sqlite3_stmt* statement) const {
    sqlite3_finalize(statement);
}

Statement::Statement(sqlite3* connection, std::string_view sql)
    : connection_(connection), lock_(connection) {
    sqlite3_stmt* statement = nullptr;
    const int result = sqlite3_prepare_v2(connection, sql.data(), static_cast<int>(sql.size()),
                                          &statement, nullptr);
    statement_.reset(statement);
    if (result != SQLITE_OK) {
        throw_last_error(connection_);
    }
}

Statement& Statement::bind(std::int64_t value) {
    if (sqlite3_bind_int64(statement_.get(), ++bound_, value) != SQLITE_OK) {
        throw_last_error(connection_);
    }
    return *this;
}

Statement& Statement::bind(std::string_view value) {
    const std::string copy(value);
    if (sqlite3_bind_text(statement_.get(), ++bound_, copy.c_str(), static_cast<int>(copy.size()),
                          SQLITE_TRANSIENT) != SQLITE_OK) {
        throw_last_error(connection_);
    }
    return *this;
}

bool Statement::step() {
    const int result = sqlite3_step(statement_.get());
    if (result != SQLITE_ROW && result != SQLITE_DONE) {
        throw_last_error(connection_);
    }
    return result == SQLITE_ROW;
}

std::int64_t Statement::integer(int column) const {
    return sqlite3_column_int64(statement_.get(), column);
}

std::string Statement::text(int column) const {
    const void* bytes = sqlite3_column_blob(statement_.get(), column);
    const int size = sqlite3_column_bytes(statement_.get(), column);
    return size == 0 ? std::string{} : std::string(static_cast<const char*>(bytes), size);
}

}
