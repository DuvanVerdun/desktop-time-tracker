#include "core/categories.h"

#include <algorithm>
#include <array>
#include <iterator>

#include "core/app_name.h"
#include "core/text.h"
#include "core/website.h"

namespace core {
namespace {

constexpr std::array<std::string_view, 3> kRuleKinds{"app", "website", "title"};

bool belongs_to(const std::string& website, const std::string& site) {
    return website == site || website.ends_with("." + site);
}

}

std::string_view to_text(RuleKind kind) { return kRuleKinds.at(static_cast<std::size_t>(kind)); }

std::optional<RuleKind> to_rule_kind(std::string_view text) {
    const auto found = std::ranges::find(kRuleKinds, text);
    if (found == kRuleKinds.end()) {
        return std::nullopt;
    }
    return static_cast<RuleKind>(std::distance(kRuleKinds.begin(), found));
}

bool is_name_taken(std::string_view name, CategoryId id, std::span<const Category> categories) {
    const std::string folded = fold_case(name);
    return folded == "other" || std::ranges::any_of(categories, [&](const Category& category) {
               return category.id != id && fold_case(category.name) == folded;
           });
}

CategoryRule guess_rule(std::string_view text, std::span<const std::string> apps) {
    const std::string folded = fold_case(text);
    const std::string name = fold_case(app_name(text));
    const auto app = std::ranges::find_if(
        apps, [&](const std::string& known) { return fold_case(app_name(known)) == name; });
    if (app != apps.end() || folded.ends_with(".exe")) {
        return {.kind = RuleKind::App, .value = app_name(app == apps.end() ? text : *app)};
    }
    const bool is_site = text.find_first_of(".:") != std::string_view::npos &&
                         text.find(' ') == std::string_view::npos;
    if (is_site) {
        const bool has_scheme = text.find("://") != std::string_view::npos;
        return {.kind = RuleKind::Website,
                .value = website_of((has_scheme ? "" : "https://") + std::string(text))};
    }
    return {.kind = RuleKind::Title, .value = std::string(text)};
}

Categorizer::Categorizer(std::span<const Category> categories)
    : rules_{{RuleKind::App, {}}, {RuleKind::Website, {}}, {RuleKind::Title, {}}} {
    for (const Category& category : categories) {
        for (const CategoryRule& rule : category.rules) {
            const bool is_app = rule.kind == RuleKind::App;
            rules_.at(rule.kind).push_back(
                {.value = fold_case(is_app ? app_name(rule.value) : rule.value),
                 .category = category.id});
        }
    }
    std::ranges::stable_sort(rules_.at(RuleKind::Website), std::ranges::greater{},
                             [](const Rule& rule) { return rule.value.size(); });
}

CategoryId Categorizer::category_of(const Window& window) const {
    const auto& titles = rules_.at(RuleKind::Title);
    const auto& websites = rules_.at(RuleKind::Website);
    const auto& apps = rules_.at(RuleKind::App);
    const std::string title = fold_case(window.title);
    const auto by_title = std::ranges::find_if(
        titles, [&](const Rule& rule) { return title.find(rule.value) != std::string::npos; });
    if (by_title != titles.end()) {
        return by_title->category;
    }
    const std::string website = website_of(window.address);
    const auto by_website = std::ranges::find_if(
        websites, [&](const Rule& rule) { return belongs_to(website, rule.value); });
    if (by_website != websites.end()) {
        return by_website->category;
    }
    const std::string app = fold_case(app_name(window.app));
    const auto by_app = std::ranges::find(apps, app, &Rule::value);
    return by_app == apps.end() ? kOther : by_app->category;
}

void Categorizer::categorize(std::span<Block> blocks) const {
    for (Block& block : blocks) {
        if (block.window) {
            block.category =
                block.chosen_category ? *block.chosen_category : category_of(*block.window);
        }
    }
}

}
