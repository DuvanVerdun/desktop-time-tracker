#include "db/settings.h"

#include "db/statement.h"

namespace db {

Settings::Settings(sqlite3* connection) : connection_(connection) {}

bool Settings::counts_videos() const {
    Statement row(connection_, "SELECT value FROM settings WHERE name = 'count_videos'");
    return !row.step() || row.integer(0) != 0;
}

void Settings::set_counts_videos(bool counts) {
    Statement(connection_,
              "INSERT OR REPLACE INTO settings (name, value) VALUES ('count_videos', ?)")
        .bind(std::int64_t{counts})
        .step();
}

std::vector<std::string> Settings::excluded_apps() const {
    return read_texts(connection_, "SELECT app FROM excluded_apps ORDER BY app");
}

void Settings::exclude_app(std::string_view app) {
    Statement(connection_, "INSERT OR IGNORE INTO excluded_apps (app) VALUES (?)").bind(app).step();
}

void Settings::include_app(std::string_view app) {
    Statement(connection_, "DELETE FROM excluded_apps WHERE app = ?").bind(app).step();
}

std::vector<std::string> Settings::title_filters() const {
    return read_texts(connection_, "SELECT word FROM title_filters ORDER BY word");
}

void Settings::set_title_filters(std::span<const std::string> words) {
    Transaction transaction(connection_);
    execute(connection_, "DELETE FROM title_filters");
    for (const std::string& word : words) {
        Statement(connection_, "INSERT OR IGNORE INTO title_filters (word) VALUES (?)")
            .bind(word)
            .step();
    }
    transaction.commit();
}

}
