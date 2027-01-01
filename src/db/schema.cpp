#include "db/schema.h"

#include <array>
#include <string>

#include "db/statement.h"

namespace db {
namespace {

constexpr std::array kUpgrades{
    R"sql(
        CREATE TABLE window_entries (
            id INTEGER PRIMARY KEY,
            start_ms INTEGER NOT NULL,
            end_ms INTEGER NOT NULL,
            app TEXT NOT NULL,
            title TEXT NOT NULL
        ) STRICT;
        CREATE INDEX window_entries_by_end ON window_entries (end_ms);
        CREATE TABLE afk_entries (
            id INTEGER PRIMARY KEY,
            start_ms INTEGER NOT NULL,
            end_ms INTEGER NOT NULL
        ) STRICT;
        CREATE INDEX afk_entries_by_end ON afk_entries (end_ms);
        CREATE TABLE excluded_apps (app TEXT PRIMARY KEY COLLATE NOCASE) STRICT;
    )sql",
    R"sql(
        CREATE TABLE watching_entries (
            id INTEGER PRIMARY KEY,
            start_ms INTEGER NOT NULL,
            end_ms INTEGER NOT NULL
        ) STRICT;
        CREATE INDEX watching_entries_by_end ON watching_entries (end_ms);
        CREATE TABLE settings (name TEXT PRIMARY KEY, value INTEGER NOT NULL) STRICT;
    )sql",
    R"sql(
        ALTER TABLE window_entries ADD COLUMN address TEXT NOT NULL DEFAULT '';
        CREATE TABLE title_filters (word TEXT PRIMARY KEY) STRICT;
    )sql",
    R"sql(
        CREATE TABLE categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE COLLATE NOCASE
        ) STRICT;
        CREATE TABLE category_rules (
            id INTEGER PRIMARY KEY,
            category_id INTEGER NOT NULL REFERENCES categories (id) ON DELETE CASCADE,
            kind TEXT NOT NULL CHECK (kind IN ('app', 'website', 'title')),
            value TEXT NOT NULL COLLATE NOCASE,
            UNIQUE (kind, value)
        ) STRICT;
        INSERT INTO categories (id, name) VALUES
            (1, 'Work'), (2, 'Learning'), (3, 'Communication'), (4, 'Entertainment'),
            (5, 'Utilities');
        INSERT INTO category_rules (category_id, kind, value) VALUES
            (1, 'app', 'VS Code'), (1, 'app', 'Terminal'), (1, 'website', 'github.com'),
            (1, 'website', 'claude.ai'), (1, 'website', 'figma.com'),
            (2, 'title', 'course'), (2, 'title', 'tutorial'),
            (2, 'website', 'learn.microsoft.com'), (2, 'website', 'developer.mozilla.org'),
            (2, 'website', 'stackoverflow.com'),
            (3, 'app', 'WhatsApp'), (3, 'app', 'Discord'), (3, 'app', 'Slack'),
            (3, 'app', 'Zoom'), (3, 'website', 'mail.google.com'),
            (4, 'website', 'youtube.com'), (4, 'website', 'netflix.com'),
            (4, 'website', 'twitch.tv'), (4, 'app', 'Spotify'), (4, 'app', 'Steam'),
            (5, 'app', 'File Explorer'), (5, 'app', 'Settings'), (5, 'app', 'Notepad'),
            (5, 'app', 'Calculator'), (5, 'app', 'Task Manager');
    )sql",
    R"sql(
        CREATE TABLE chosen_categories (
            entry_id INTEGER PRIMARY KEY REFERENCES window_entries (id) ON DELETE CASCADE,
            category_id INTEGER REFERENCES categories (id) ON DELETE CASCADE
        ) STRICT;
        CREATE INDEX chosen_categories_by_category ON chosen_categories (category_id);
        CREATE TABLE away_labels (
            id INTEGER PRIMARY KEY,
            start_ms INTEGER NOT NULL,
            end_ms INTEGER NOT NULL,
            label TEXT NOT NULL
        ) STRICT;
    )sql",
};

}

void upgrade(sqlite3* connection) {
    Statement read_version(connection, "PRAGMA user_version");
    read_version.step();
    const auto version = static_cast<std::size_t>(read_version.integer(0));
    if (version > kUpgrades.size()) {
        throw DatabaseError("The database was made by a newer version of the app.");
    }
    for (std::size_t next = version; next < kUpgrades.size(); ++next) {
        Transaction transaction(connection);
        const std::string sql =
            std::string(kUpgrades.at(next)) + "PRAGMA user_version = " + std::to_string(next + 1);
        execute(connection, sql.c_str());
        transaction.commit();
    }
}

}
