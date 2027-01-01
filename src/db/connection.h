#pragma once

#include <filesystem>
#include <memory>
#include <stdexcept>

struct sqlite3;
struct sqlite3_mutex;

namespace db {

/// Thrown when SQLite reports a problem.
class DatabaseError : public std::runtime_error {
  public:
    using std::runtime_error::runtime_error;
};

/// Throws a DatabaseError with SQLite's description of its last problem.
[[noreturn]] void throw_last_error(sqlite3* connection);

/// Keeps other threads from using the connection while it exists.
class ConnectionLock {
  public:
    explicit ConnectionLock(sqlite3* connection);

  private:
    struct Leaver {
        void operator()(sqlite3_mutex* mutex) const;
    };

    std::unique_ptr<sqlite3_mutex, Leaver> mutex_;
};

/// Closes a connection when nobody owns it anymore.
struct ConnectionCloser {
    void operator()(sqlite3* connection) const;
};

/// An open SQLite file.
using Connection = std::unique_ptr<sqlite3, ConnectionCloser>;

/// Opens a file, creating it if needed.
/// @throws DatabaseError if the file cannot be used.
Connection open_connection(const std::filesystem::path& file);

}
