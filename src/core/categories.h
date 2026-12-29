#pragma once

#include <cstdint>
#include <map>
#include <optional>
#include <span>
#include <string>
#include <string_view>
#include <vector>

#include "core/timeline.h"

namespace core {

/// Identifies a category, or one of its rules.
using CategoryId = std::int64_t;

/// The category of everything that matches no rule.
constexpr CategoryId kOther = 0;

/// The part of a window that a rule looks at.
enum class RuleKind : std::uint8_t { App, Website, Title };

/// Returns the name of a rule kind, such as `app`.
std::string_view to_text(RuleKind kind);

/// Reads the name of a rule kind, or returns nothing if there is no such kind.
std::optional<RuleKind> to_rule_kind(std::string_view text);

/// Puts the windows that match it into a category.
struct CategoryRule {
    CategoryId id = 0;
    RuleKind kind = RuleKind::App;

    /// An app such as `VS Code`, a site such as `github.com`, or a part of a title.
    std::string value;

    bool operator==(const CategoryRule&) const = default;
};

/// A group of activities, such as Work.
struct Category {
    CategoryId id = 0;
    std::string name;
    std::vector<CategoryRule> rules;

    bool operator==(const Category&) const = default;
};

/// Finds the category of windows. Titles beat websites, and websites beat apps.
class Categorizer {
  public:
    explicit Categorizer(std::span<const Category> categories);

    /// Returns the category of a window, or `kOther`.
    [[nodiscard]] CategoryId category_of(const Window& window) const;

    /// Fills in the category of every block that has a window.
    void categorize(std::span<Block> blocks) const;

  private:
    struct Rule {
        std::string value;
        CategoryId category;
    };

    std::map<RuleKind, std::vector<Rule>> rules_;
};

}
