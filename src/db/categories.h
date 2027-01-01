#pragma once

#include <string_view>
#include <vector>

#include "core/categories.h"

struct sqlite3;

namespace db {

/// The categories and the rules that fill them.
class Categories {
  public:
    /// The connection must outlive this.
    explicit Categories(sqlite3* connection);

    /// Returns the categories and their rules, in the order they were made.
    [[nodiscard]] std::vector<core::Category> all() const;

    /// Makes a category without rules.
    void add(std::string_view name);

    /// Changes the name of a category.
    void rename(core::CategoryId id, std::string_view name);

    /// Deletes a category and its rules.
    void remove(core::CategoryId id);

    /// Adds a rule. If another category has the same rule, it moves to this one.
    void add_rule(core::CategoryId category, core::RuleKind kind, std::string_view value);

    /// Deletes a rule.
    void remove_rule(core::CategoryId id);

  private:
    sqlite3* connection_;
};

}
