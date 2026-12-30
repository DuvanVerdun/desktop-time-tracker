#include "db/database.h"

#include <sqlite3.h>

#include <array>
#include <format>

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

std::int64_t to_ms(core::TimePoint time) { return time.time_since_epoch().count(); }

core::TimePoint from_ms(std::int64_t ms) { return core::TimePoint{std::chrono::milliseconds{ms}}; }

core::TimeRange read_range(const Statement& row) {
    return {.start = from_ms(row.integer(0)), .end = from_ms(row.integer(1))};
}

std::string to_utf8(const std::filesystem::path& path) {
    const std::u8string text = path.u8string();
    return {text.begin(), text.end()};
}

struct CopyCloser {
    void operator()(sqlite3_backup* copy) const { sqlite3_backup_finish(copy); }
};

struct MutexLeaver {
    void operator()(sqlite3_mutex* mutex) const { sqlite3_mutex_leave(mutex); }
};

/// Makes other threads wait before using the connection.
std::unique_ptr<sqlite3_mutex, MutexLeaver> lock(sqlite3* connection) {
    sqlite3_mutex* mutex = sqlite3_db_mutex(connection);
    sqlite3_mutex_enter(mutex);
    return std::unique_ptr<sqlite3_mutex, MutexLeaver>(mutex);
}

}

void Database::Closer::operator()(sqlite3* connection) const { sqlite3_close_v2(connection); }

Database::Database(const std::filesystem::path& file) {
    sqlite3* connection = nullptr;
    const int result = sqlite3_open_v2(
        to_utf8(file).c_str(), &connection,
        SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX, nullptr);
    connection_.reset(connection);
    if (result != SQLITE_OK) {
        throw_last_error(connection);
    }
    execute(connection,
            "PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; "
            "PRAGMA secure_delete = ON;");
    upgrade();
}

void Database::upgrade() {
    Statement read_version(connection_.get(), "PRAGMA user_version");
    read_version.step();
    const auto version = static_cast<std::size_t>(read_version.integer(0));
    if (version > kUpgrades.size()) {
        throw DatabaseError("The database was made by a newer version of the app.");
    }
    for (std::size_t next = version; next < kUpgrades.size(); ++next) {
        Transaction transaction(connection_.get());
        const std::string sql =
            std::string(kUpgrades.at(next)) + "PRAGMA user_version = " + std::to_string(next + 1);
        execute(connection_.get(), sql.c_str());
        transaction.commit();
    }
}

core::EntryId Database::add_window(const core::WindowEntry& entry) {
    Statement insert(connection_.get(),
                     "INSERT INTO window_entries (start_ms, end_ms, app, title, address) "
                     "VALUES (?, ?, ?, ?, ?) RETURNING id");
    insert.bind(to_ms(entry.range.start))
        .bind(to_ms(entry.range.end))
        .bind(entry.window.app)
        .bind(entry.window.title)
        .bind(entry.window.address)
        .step();
    return insert.integer(0);
}

core::EntryId Database::add_stretch(std::string_view sql, const core::TimeRange& range) {
    Statement insert(connection_.get(), sql);
    insert.bind(to_ms(range.start)).bind(to_ms(range.end)).step();
    return insert.integer(0);
}

void Database::set_end(std::string_view sql, core::EntryId id, core::TimePoint end) {
    Statement(connection_.get(), sql).bind(to_ms(end)).bind(id).step();
}

void Database::set_window_end(core::EntryId id, core::TimePoint end) {
    set_end("UPDATE window_entries SET end_ms = ? WHERE id = ?", id, end);
}

core::EntryId Database::add_afk(const core::TimeRange& range) {
    return add_stretch("INSERT INTO afk_entries (start_ms, end_ms) VALUES (?, ?) RETURNING id",
                       range);
}

void Database::set_afk_end(core::EntryId id, core::TimePoint end) {
    set_end("UPDATE afk_entries SET end_ms = ? WHERE id = ?", id, end);
}

core::EntryId Database::add_watching(const core::TimeRange& range) {
    return add_stretch("INSERT INTO watching_entries (start_ms, end_ms) VALUES (?, ?) RETURNING id",
                       range);
}

void Database::set_watching_end(core::EntryId id, core::TimePoint end) {
    set_end("UPDATE watching_entries SET end_ms = ? WHERE id = ?", id, end);
}

std::vector<core::WindowEntry> Database::windows(const core::TimeRange& range) const {
    constexpr int kIdColumn = 5;
    constexpr int kIsChosenColumn = 6;
    constexpr int kChosenColumn = 7;
    Statement rows(connection_.get(),
                   "SELECT w.start_ms, w.end_ms, w.app, w.title, w.address, w.id, "
                   "c.entry_id IS NOT NULL, c.category_id FROM window_entries w "
                   "LEFT JOIN chosen_categories c ON c.entry_id = w.id "
                   "WHERE w.end_ms > ? AND w.start_ms < ? ORDER BY w.start_ms");
    rows.bind(to_ms(range.start)).bind(to_ms(range.end));
    std::vector<core::WindowEntry> entries;
    while (rows.step()) {
        entries.push_back(
            {.range = read_range(rows),
             .window = {.app = rows.text(2), .title = rows.text(3), .address = rows.text(4)},
             .id = rows.integer(kIdColumn),
             .chosen_category = rows.integer(kIsChosenColumn) == 0
                                    ? std::nullopt
                                    : std::optional(rows.integer(kChosenColumn))});
    }
    return entries;
}

std::vector<core::TimeRange> Database::stretches(std::string_view sql,
                                                 const core::TimeRange& range) const {
    Statement rows(connection_.get(), sql);
    rows.bind(to_ms(range.start)).bind(to_ms(range.end));
    std::vector<core::TimeRange> entries;
    while (rows.step()) {
        entries.push_back(read_range(rows));
    }
    return entries;
}

std::vector<core::TimeRange> Database::afk(const core::TimeRange& range) const {
    return stretches(
        "SELECT start_ms, end_ms FROM afk_entries "
        "WHERE end_ms > ? AND start_ms < ? ORDER BY start_ms",
        range);
}

std::vector<core::TimeRange> Database::watching(const core::TimeRange& range) const {
    return stretches(
        "SELECT start_ms, end_ms FROM watching_entries "
        "WHERE end_ms > ? AND start_ms < ? ORDER BY start_ms",
        range);
}

std::optional<core::TimePoint> Database::first_entry() const {
    Statement row(connection_.get(),
                  "SELECT min(start_ms) FROM (SELECT start_ms FROM window_entries "
                  "UNION ALL SELECT start_ms FROM afk_entries) HAVING count(*) > 0");
    return row.step() ? std::optional(from_ms(row.integer(0))) : std::nullopt;
}

void Database::add_history(std::span<const core::WindowEntry> windows,
                           std::span<const core::TimeRange> afk) {
    Transaction transaction(connection_.get());
    for (const core::WindowEntry& entry : windows) {
        add_window(entry);
    }
    for (const core::TimeRange& stretch : afk) {
        add_afk(stretch);
    }
    transaction.commit();
}

bool Database::counts_videos() const {
    Statement row(connection_.get(), "SELECT value FROM settings WHERE name = 'count_videos'");
    return !row.step() || row.integer(0) != 0;
}

void Database::set_counts_videos(bool counts) {
    Statement(connection_.get(),
              "INSERT OR REPLACE INTO settings (name, value) VALUES ('count_videos', ?)")
        .bind(std::int64_t{counts})
        .step();
}

std::vector<std::string> Database::texts(std::string_view sql) const {
    Statement rows(connection_.get(), sql);
    std::vector<std::string> found;
    while (rows.step()) {
        found.push_back(rows.text(0));
    }
    return found;
}

std::vector<std::string> Database::excluded_apps() const {
    return texts("SELECT app FROM excluded_apps ORDER BY app");
}

void Database::exclude_app(std::string_view app) {
    Statement(connection_.get(), "INSERT OR IGNORE INTO excluded_apps (app) VALUES (?)")
        .bind(app)
        .step();
}

void Database::include_app(std::string_view app) {
    Statement(connection_.get(), "DELETE FROM excluded_apps WHERE app = ?").bind(app).step();
}

std::vector<std::string> Database::title_filters() const {
    return texts("SELECT word FROM title_filters ORDER BY word");
}

void Database::set_title_filters(std::span<const std::string> words) {
    Transaction transaction(connection_.get());
    execute(connection_.get(), "DELETE FROM title_filters");
    for (const std::string& word : words) {
        Statement(connection_.get(), "INSERT OR IGNORE INTO title_filters (word) VALUES (?)")
            .bind(word)
            .step();
    }
    transaction.commit();
}

std::vector<std::string> Database::recorded_apps() const {
    return texts("SELECT DISTINCT app FROM window_entries ORDER BY app");
}

std::vector<core::Category> Database::categories() const {
    Statement rows(connection_.get(),
                   "SELECT c.id, c.name, r.id, r.kind, r.value FROM categories c "
                   "LEFT JOIN category_rules r ON r.category_id = c.id ORDER BY c.id, r.id");
    std::vector<core::Category> found;
    while (rows.step()) {
        if (found.empty() || found.back().id != rows.integer(0)) {
            found.push_back({.id = rows.integer(0), .name = rows.text(1), .rules = {}});
        }
        if (rows.integer(2) != 0) {
            found.back().rules.push_back(
                {.id = rows.integer(2),
                 .kind = core::to_rule_kind(rows.text(3)).value_or(core::RuleKind::App),
                 .value = rows.text(4)});
        }
    }
    return found;
}

void Database::add_category(std::string_view name) {
    Statement(connection_.get(), "INSERT INTO categories (name) VALUES (?)").bind(name).step();
}

void Database::rename_category(core::CategoryId id, std::string_view name) {
    Statement(connection_.get(), "UPDATE categories SET name = ? WHERE id = ?")
        .bind(name)
        .bind(id)
        .step();
}

void Database::delete_category(core::CategoryId id) {
    Statement(connection_.get(), "DELETE FROM categories WHERE id = ?").bind(id).step();
}

void Database::add_rule(core::CategoryId category, core::RuleKind kind, std::string_view value) {
    Statement(connection_.get(),
              "INSERT OR REPLACE INTO category_rules (category_id, kind, value) VALUES (?, ?, ?)")
        .bind(category)
        .bind(core::to_text(kind))
        .bind(value)
        .step();
}

void Database::delete_rule(core::CategoryId id) {
    Statement(connection_.get(), "DELETE FROM category_rules WHERE id = ?").bind(id).step();
}

std::vector<core::CategoryChoice> Database::choose_categories(
    std::span<const core::CategoryChoice> choices) {
    Transaction transaction(connection_.get());
    std::vector<core::CategoryChoice> previous;
    previous.reserve(choices.size());
    for (const core::CategoryChoice& choice : choices) {
        Statement row(connection_.get(),
                      "SELECT category_id FROM chosen_categories WHERE entry_id = ?");
        const bool had_choice = row.bind(choice.entry).step();
        previous.push_back({.entry = choice.entry,
                            .category = had_choice ? std::optional(row.integer(0)) : std::nullopt});
        if (choice.category) {
            Statement(connection_.get(),
                      "INSERT OR REPLACE INTO chosen_categories (entry_id, category_id) "
                      "SELECT id, nullif(?, 0) FROM window_entries WHERE id = ?")
                .bind(*choice.category)
                .bind(choice.entry)
                .step();
        } else {
            Statement(connection_.get(), "DELETE FROM chosen_categories WHERE entry_id = ?")
                .bind(choice.entry)
                .step();
        }
    }
    transaction.commit();
    return previous;
}

std::vector<core::AwayLabel> Database::away_labels(const core::TimeRange& range) const {
    Statement rows(connection_.get(),
                   "SELECT start_ms, end_ms, label FROM away_labels "
                   "WHERE end_ms > ? AND start_ms < ? ORDER BY start_ms");
    rows.bind(to_ms(range.start)).bind(to_ms(range.end));
    std::vector<core::AwayLabel> labels;
    while (rows.step()) {
        labels.push_back({.range = read_range(rows), .text = rows.text(2)});
    }
    return labels;
}

void Database::set_away_label(const core::AwayLabel& label) {
    Transaction transaction(connection_.get());
    Statement(connection_.get(), "DELETE FROM away_labels WHERE end_ms > ? AND start_ms < ?")
        .bind(to_ms(label.range.start))
        .bind(to_ms(label.range.end))
        .step();
    if (!label.text.empty()) {
        Statement(connection_.get(),
                  "INSERT INTO away_labels (start_ms, end_ms, label) VALUES (?, ?, ?)")
            .bind(to_ms(label.range.start))
            .bind(to_ms(label.range.end))
            .bind(label.text)
            .step();
    }
    transaction.commit();
}

void Database::split_window(core::TimePoint at) {
    Statement found(connection_.get(),
                    "SELECT id FROM window_entries WHERE start_ms < ?1 AND end_ms > ?1");
    if (!found.bind(to_ms(at)).step()) {
        return;
    }
    const core::EntryId first = found.integer(0);
    Statement second(connection_.get(),
                     "INSERT INTO window_entries (start_ms, end_ms, app, title, address) "
                     "SELECT ?, end_ms, app, title, address FROM window_entries WHERE id = ? "
                     "RETURNING id");
    second.bind(to_ms(at)).bind(first).step();
    Statement(connection_.get(),
              "INSERT INTO chosen_categories (entry_id, category_id) "
              "SELECT ?, category_id FROM chosen_categories WHERE entry_id = ?")
        .bind(second.integer(0))
        .bind(first)
        .step();
    set_window_end(first, at);
}

void Database::delete_range(const core::TimeRange& range) {
    Transaction transaction(connection_.get());
    split_window(range.start);
    split_window(range.end);
    delete_inside("window_entries", range);
    for (const std::string_view table : {"afk_entries", "watching_entries", "away_labels"}) {
        const std::string_view columns = table == "away_labels" ? "end_ms, label" : "end_ms";
        const std::string split = std::format(
            "INSERT INTO {0} (start_ms, {1}) SELECT ?1, {1} FROM {0} "
            "WHERE start_ms < ?1 AND end_ms > ?1",
            table, columns);
        const std::string trim =
            std::format("UPDATE {} SET end_ms = ?1 WHERE start_ms < ?1 AND end_ms > ?1", table);
        for (const core::TimePoint at : {range.start, range.end}) {
            Statement(connection_.get(), split).bind(to_ms(at)).step();
            Statement(connection_.get(), trim).bind(to_ms(at)).step();
        }
        delete_inside(table, range);
    }
    transaction.commit();
    execute(connection_.get(), "PRAGMA wal_checkpoint(TRUNCATE)");
}

void Database::delete_inside(std::string_view table, const core::TimeRange& range) {
    Statement(connection_.get(),
              std::format("DELETE FROM {} WHERE start_ms >= ? AND end_ms <= ?", table))
        .bind(to_ms(range.start))
        .bind(to_ms(range.end))
        .step();
}

void Database::copy_to(const std::filesystem::path& file) const {
    Statement(connection_.get(), "VACUUM INTO ?").bind(to_utf8(file)).step();
}

void Database::replace_with(const std::filesystem::path& file) {
    const Database source(file);
    const auto alone = lock(connection_.get());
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
