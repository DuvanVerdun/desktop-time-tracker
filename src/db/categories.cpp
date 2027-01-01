#include "db/categories.h"

#include "db/statement.h"

namespace db {

Categories::Categories(sqlite3* connection) : connection_(connection) {}

std::vector<core::Category> Categories::all() const {
    Statement rows(connection_,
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

void Categories::add(std::string_view name) {
    Statement(connection_, "INSERT INTO categories (name) VALUES (?)").bind(name).step();
}

void Categories::rename(core::CategoryId id, std::string_view name) {
    Statement(connection_, "UPDATE categories SET name = ? WHERE id = ?")
        .bind(name)
        .bind(id)
        .step();
}

void Categories::remove(core::CategoryId id) {
    Statement(connection_, "DELETE FROM categories WHERE id = ?").bind(id).step();
}

void Categories::add_rule(core::CategoryId category, core::RuleKind kind, std::string_view value) {
    Statement(connection_,
              "INSERT OR REPLACE INTO category_rules (category_id, kind, value) VALUES (?, ?, ?)")
        .bind(category)
        .bind(core::to_text(kind))
        .bind(value)
        .step();
}

void Categories::remove_rule(core::CategoryId id) {
    Statement(connection_, "DELETE FROM category_rules WHERE id = ?").bind(id).step();
}

}
