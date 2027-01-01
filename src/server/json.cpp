#include "server/json.h"

#include "core/app_name.h"
#include "core/website.h"

namespace server {
namespace {

using nlohmann::json;

std::int64_t to_ms(core::TimePoint time) { return time.time_since_epoch().count(); }

json to_json(const std::optional<core::Window>& window) {
    if (!window) {
        return nullptr;
    }
    return {{"app", window->app},
            {"name", core::app_name(window->app)},
            {"title", window->title},
            {"address", window->address},
            {"website", core::website_of(window->address)}};
}

}

json to_json(const core::Block& block) {
    return {{"start", to_ms(block.range.start)},
            {"end", to_ms(block.range.end)},
            {"window", to_json(block.window)},
            {"watching", block.watching},
            {"category", block.category},
            {"categoryChosen", block.chosen_category.has_value()},
            {"entry", block.entry},
            {"label", block.label}};
}

json to_json(const core::PlaceTotal& total) {
    return {{"app", total.app},
            {"name", core::app_name(total.app)},
            {"website", total.website},
            {"category", total.category},
            {"total", total.total.count()}};
}

json to_json(const core::TitleTotal& total) {
    json written = to_json(total.place);
    written.emplace("title", total.title);
    return written;
}

json to_json(const core::CategoryTotal& total) {
    return {{"id", total.category}, {"total", total.total.count()}};
}

json to_json(const core::Category& category) {
    json rules = json::array();
    for (const core::CategoryRule& rule : category.rules) {
        rules.push_back(
            {{"id", rule.id}, {"kind", core::to_text(rule.kind)}, {"value", rule.value}});
    }
    return {{"id", category.id}, {"name", category.name}, {"rules", std::move(rules)}};
}

json to_json(const core::SearchResult& result) {
    return {{"window", to_json(result.window)},
            {"category", result.category},
            {"label", result.label},
            {"total", result.total.count()},
            {"start", to_ms(result.last.start)},
            {"end", to_ms(result.last.end)}};
}

json to_json(const core::CategoryChoice& choice) {
    return {{"entry", choice.entry},
            {"category", choice.category ? json(*choice.category) : json(nullptr)}};
}

}
