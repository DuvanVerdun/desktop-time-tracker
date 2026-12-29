add_library(db STATIC backups.cpp database.cpp statement.cpp)
target_link_libraries(db PUBLIC core PRIVATE sqlite3)
use_quality(db)
