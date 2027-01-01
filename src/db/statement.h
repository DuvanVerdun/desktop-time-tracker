#pragma once

#include <cstdint>
#include <memory>
#include <string>
#include <string_view>
#include <vector>

#include "core/time_range.h"
#include "db/connection.h"

struct sqlite3_stmt;

namespace db {

/// Changes that are saved together or not at all. Other threads wait until they are done.
class Transaction {
  public:
    /// @throws DatabaseError if this thread already has one open.
    explicit Transaction(sqlite3* connection);

    /// Undoes the changes unless they were saved.
    ~Transaction();
    Transaction(const Transaction&) = delete;
    Transaction& operator=(const Transaction&) = delete;
    Transaction(Transaction&&) = delete;
    Transaction& operator=(Transaction&&) = delete;

    /// Saves the changes.
    void commit();

  private:
    sqlite3* connection_;
    ConnectionLock lock_;
    bool open_ = true;
};

/// Runs SQL that has no values and no results.
/// @throws DatabaseError if it fails.
void execute(sqlite3* connection, const char* sql);

/// One SQL command and its values. Other threads wait until it is gone.
class Statement {
  public:
    /// @throws DatabaseError if the SQL is not valid.
    Statement(sqlite3* connection, std::string_view sql);

    /// Fills the next `?` in the SQL.
    Statement& bind(std::int64_t value);

    /// Fills the next `?` in the SQL.
    Statement& bind(std::string_view value);

    /// Fills the next `?` in the SQL.
    Statement& bind(core::TimePoint value);

    /// Fills the next two `?` in the SQL, with the start and the end.
    Statement& bind(const core::TimeRange& value);

    /// Moves to the next row.
    /// @return False when there are no more rows.
    bool step();

    /// Reads a number from the current row.
    [[nodiscard]] std::int64_t integer(int column) const;

    /// Reads text from the current row.
    [[nodiscard]] std::string text(int column) const;

    /// Reads a time from the current row.
    [[nodiscard]] core::TimePoint time(int column) const;

    /// Reads a start and an end from the first two columns of the current row.
    [[nodiscard]] core::TimeRange range() const;

  private:
    struct Finalizer {
        void operator()(sqlite3_stmt* statement) const;
    };

    sqlite3* connection_;
    ConnectionLock lock_;
    std::unique_ptr<sqlite3_stmt, Finalizer> statement_;
    int bound_ = 0;
};

/// Returns the first column of every row.
std::vector<std::string> read_texts(sqlite3* connection, std::string_view sql);

}
