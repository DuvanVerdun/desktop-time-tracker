add_library(db STATIC
    backups.cpp categories.cpp connection.cpp database.cpp edits.cpp entries.cpp schema.cpp
    settings.cpp statement.cpp)
target_link_libraries(db PUBLIC core PRIVATE sqlite3)
use_quality(db)
