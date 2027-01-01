#include "db/entries.h"

#include "db/statement.h"

namespace db {

Entries::Entries(sqlite3* connection) : connection_(connection) {}

core::EntryId Entries::add_window(const core::WindowEntry& entry) {
    Statement insert(connection_,
                     "INSERT INTO window_entries (start_ms, end_ms, app, title, address) "
                     "VALUES (?, ?, ?, ?, ?) RETURNING id");
    insert.bind(entry.range)
        .bind(entry.window.app)
        .bind(entry.window.title)
        .bind(entry.window.address)
        .step();
    return insert.integer(0);
}

core::EntryId Entries::add_stretch(std::string_view sql, const core::TimeRange& range) {
    Statement insert(connection_, sql);
    insert.bind(range).step();
    return insert.integer(0);
}

void Entries::set_end(std::string_view sql, core::EntryId id, core::TimePoint end) {
    Statement(connection_, sql).bind(end).bind(id).step();
}

void Entries::set_window_end(core::EntryId id, core::TimePoint end) {
    set_end("UPDATE window_entries SET end_ms = ? WHERE id = ?", id, end);
}

core::EntryId Entries::add_afk(const core::TimeRange& range) {
    return add_stretch("INSERT INTO afk_entries (start_ms, end_ms) VALUES (?, ?) RETURNING id",
                       range);
}

void Entries::set_afk_end(core::EntryId id, core::TimePoint end) {
    set_end("UPDATE afk_entries SET end_ms = ? WHERE id = ?", id, end);
}

core::EntryId Entries::add_watching(const core::TimeRange& range) {
    return add_stretch("INSERT INTO watching_entries (start_ms, end_ms) VALUES (?, ?) RETURNING id",
                       range);
}

void Entries::set_watching_end(core::EntryId id, core::TimePoint end) {
    set_end("UPDATE watching_entries SET end_ms = ? WHERE id = ?", id, end);
}

std::vector<core::WindowEntry> Entries::windows(const core::TimeRange& range) const {
    constexpr int kIdColumn = 5;
    constexpr int kIsChosenColumn = 6;
    constexpr int kChosenColumn = 7;
    Statement rows(connection_,
                   "SELECT w.start_ms, w.end_ms, w.app, w.title, w.address, w.id, "
                   "c.entry_id IS NOT NULL, c.category_id FROM window_entries w "
                   "LEFT JOIN chosen_categories c ON c.entry_id = w.id "
                   "WHERE w.end_ms > ? AND w.start_ms < ? ORDER BY w.start_ms");
    rows.bind(range);
    std::vector<core::WindowEntry> entries;
    while (rows.step()) {
        entries.push_back(
            {.range = rows.range(),
             .window = {.app = rows.text(2), .title = rows.text(3), .address = rows.text(4)},
             .id = rows.integer(kIdColumn),
             .chosen_category = rows.integer(kIsChosenColumn) == 0
                                    ? std::nullopt
                                    : std::optional(rows.integer(kChosenColumn))});
    }
    return entries;
}

std::vector<core::TimeRange> Entries::stretches(std::string_view sql,
                                                const core::TimeRange& range) const {
    Statement rows(connection_, sql);
    rows.bind(range);
    std::vector<core::TimeRange> entries;
    while (rows.step()) {
        entries.push_back(rows.range());
    }
    return entries;
}

std::vector<core::TimeRange> Entries::afk(const core::TimeRange& range) const {
    return stretches(
        "SELECT start_ms, end_ms FROM afk_entries "
        "WHERE end_ms > ? AND start_ms < ? ORDER BY start_ms",
        range);
}

std::vector<core::TimeRange> Entries::watching(const core::TimeRange& range) const {
    return stretches(
        "SELECT start_ms, end_ms FROM watching_entries "
        "WHERE end_ms > ? AND start_ms < ? ORDER BY start_ms",
        range);
}

std::optional<core::TimePoint> Entries::first_entry() const {
    Statement row(connection_,
                  "SELECT min(start_ms) FROM (SELECT start_ms FROM window_entries "
                  "UNION ALL SELECT start_ms FROM afk_entries) HAVING count(*) > 0");
    return row.step() ? std::optional(row.time(0)) : std::nullopt;
}

void Entries::add_history(std::span<const core::WindowEntry> windows,
                          std::span<const core::TimeRange> afk) {
    Transaction transaction(connection_);
    for (const core::WindowEntry& entry : windows) {
        add_window(entry);
    }
    for (const core::TimeRange& stretch : afk) {
        add_afk(stretch);
    }
    transaction.commit();
}

std::vector<std::string> Entries::recorded_apps() const {
    return read_texts(connection_, "SELECT DISTINCT app FROM window_entries ORDER BY app");
}

}
