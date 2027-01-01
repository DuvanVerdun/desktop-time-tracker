#pragma once

#include <nlohmann/json.hpp>

#include "core/categories.h"
#include "core/search.h"
#include "core/timeline.h"
#include "core/totals.h"

namespace server {

/// Writes a block the way the page reads it, with times in milliseconds.
nlohmann::json to_json(const core::Block& block);

/// Writes the time of an app or website.
nlohmann::json to_json(const core::PlaceTotal& total);

/// Writes the time of a window title.
nlohmann::json to_json(const core::TitleTotal& total);

/// Writes the time of a category.
nlohmann::json to_json(const core::CategoryTotal& total);

/// Writes a category and its rules.
nlohmann::json to_json(const core::Category& category);

/// Writes what was found in one title or label.
nlohmann::json to_json(const core::SearchResult& result);

/// Writes the category of an entry. Null means the one that the rules give it.
nlohmann::json to_json(const core::CategoryChoice& choice);

/// Writes a list, item by item.
template <typename Items>
nlohmann::json to_json_list(const Items& items) {
    nlohmann::json list = nlohmann::json::array();
    for (const auto& item : items) {
        list.push_back(to_json(item));
    }
    return list;
}

}
