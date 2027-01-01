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

/// Tells whether a name can't be given to a category, because another one or "Other" has it. Case
/// is ignored.
/// @param id The category that gets the name, or `kOther` for a new one.
bool is_name_taken(std::string_view name, CategoryId id, std::span<const Category> categories);

/// Finds out what the user means by a text: an app or program, a site, or else a part of a title.
/// @param apps The apps that are known, by program or name.
/// @return A rule without id. Its value is empty if the text says nothing.
CategoryRule guess_rule(std::string_view text, std::span<const std::string> apps);

/// Finds the category of windows. What the user chose for an entry beats every rule. Titles beat
/// websites, and websites beat apps.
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
