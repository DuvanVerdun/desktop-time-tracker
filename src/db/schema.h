#pragma once

struct sqlite3;

namespace db {

/// Gives a database the structure this version of the app needs. Each step is saved on its own.
/// @throws DatabaseError if a newer version of the app made the database.
void upgrade(sqlite3* connection);

}
