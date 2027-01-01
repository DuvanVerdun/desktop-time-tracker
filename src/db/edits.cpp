#include "db/edits.h"

#include <format>

#include "db/statement.h"

namespace db {

Edits::Edits(sqlite3* connection) : connection_(connection) {}

std::vector<core::CategoryChoice> Edits::choose_categories(
    std::span<const core::CategoryChoice> choices) {
    Transaction transaction(connection_);
    std::vector<core::CategoryChoice> previous;
    previous.reserve(choices.size());
    for (const core::CategoryChoice& choice : choices) {
        Statement row(connection_, "SELECT category_id FROM chosen_categories WHERE entry_id = ?");
        const bool had_choice = row.bind(choice.entry).step();
        previous.push_back({.entry = choice.entry,
                            .category = had_choice ? std::optional(row.integer(0)) : std::nullopt});
        if (choice.category) {
            Statement(connection_,
                      "INSERT OR REPLACE INTO chosen_categories (entry_id, category_id) "
                      "SELECT id, nullif(?, 0) FROM window_entries WHERE id = ?")
                .bind(*choice.category)
                .bind(choice.entry)
                .step();
        } else {
            Statement(connection_, "DELETE FROM chosen_categories WHERE entry_id = ?")
                .bind(choice.entry)
                .step();
        }
    }
    transaction.commit();
    return previous;
}

std::vector<core::AwayLabel> Edits::away_labels(const core::TimeRange& range) const {
    Statement rows(connection_,
                   "SELECT start_ms, end_ms, label FROM away_labels "
                   "WHERE end_ms > ? AND start_ms < ? ORDER BY start_ms");
    rows.bind(range);
    std::vector<core::AwayLabel> labels;
    while (rows.step()) {
        labels.push_back({.range = rows.range(), .text = rows.text(2)});
    }
    return labels;
}

void Edits::set_away_label(const core::AwayLabel& label) {
    Transaction transaction(connection_);
    Statement(connection_, "DELETE FROM away_labels WHERE end_ms > ? AND start_ms < ?")
        .bind(label.range)
        .step();
    if (!label.text.empty()) {
        Statement(connection_, "INSERT INTO away_labels (start_ms, end_ms, label) VALUES (?, ?, ?)")
            .bind(label.range)
            .bind(label.text)
            .step();
    }
    transaction.commit();
}

void Edits::split_window(core::TimePoint at) {
    Statement found(connection_,
                    "SELECT id FROM window_entries WHERE start_ms < ?1 AND end_ms > ?1");
    if (!found.bind(at).step()) {
        return;
    }
    const core::EntryId first = found.integer(0);
    Statement second(connection_,
                     "INSERT INTO window_entries (start_ms, end_ms, app, title, address) "
                     "SELECT ?, end_ms, app, title, address FROM window_entries WHERE id = ? "
                     "RETURNING id");
    second.bind(at).bind(first).step();
    Statement(connection_,
              "INSERT INTO chosen_categories (entry_id, category_id) "
              "SELECT ?, category_id FROM chosen_categories WHERE entry_id = ?")
        .bind(second.integer(0))
        .bind(first)
        .step();
    Statement(connection_, "UPDATE window_entries SET end_ms = ? WHERE id = ?")
        .bind(at)
        .bind(first)
        .step();
}

void Edits::delete_range(const core::TimeRange& range) {
    Transaction transaction(connection_);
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
            Statement(connection_, split).bind(at).step();
            Statement(connection_, trim).bind(at).step();
        }
        delete_inside(table, range);
    }
    transaction.commit();
    execute(connection_, "PRAGMA wal_checkpoint(TRUNCATE)");
}

void Edits::delete_inside(std::string_view table, const core::TimeRange& range) {
    Statement(connection_, std::format("DELETE FROM {} WHERE start_ms >= ? AND end_ms <= ?", table))
        .bind(range)
        .step();
}

}
