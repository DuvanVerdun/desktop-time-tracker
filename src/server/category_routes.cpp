#include <httplib.h>

#include <nlohmann/json.hpp>

#include "core/categories.h"
#include "server/json.h"
#include "server/requests.h"
#include "server/routes.h"

namespace server {
namespace {

using httplib::Request;
using httplib::Response;

void give_categories(const db::Database& database, Response& response) {
    reply(response, {{"categories", to_json_list(database.categories().all())}});
}

/// Reads the name for a category.
/// @param id The category that gets the name, or `kOther` for a new one.
std::string read_name(const Request& request, const db::Database& database, core::CategoryId id) {
    std::string name = read_text(request, "name");
    if (name.empty()) {
        throw RequestError(httplib::StatusCode::BadRequest_400, "Write a name.");
    }
    if (core::is_name_taken(name, id, database.categories().all())) {
        throw RequestError(httplib::StatusCode::Conflict_409,
                           "There is already a category with that name.");
    }
    return name;
}

/// Returns every app that was recorded or is in a category.
std::vector<std::string> known_apps(const db::Database& database) {
    std::vector<std::string> apps = database.entries().recorded_apps();
    for (const core::Category& category : database.categories().all()) {
        for (const core::CategoryRule& rule : category.rules) {
            if (rule.kind == core::RuleKind::App) {
                apps.push_back(rule.value);
            }
        }
    }
    return apps;
}

core::CategoryRule read_rule(const Request& request, const db::Database& database) {
    core::CategoryRule rule = core::guess_rule(read_text(request, "value"), known_apps(database));
    if (rule.value.empty()) {
        throw RequestError(httplib::StatusCode::BadRequest_400, "Write an app, a site or a word.");
    }
    return rule;
}

}

void add_category_routes(httplib::Server& http, db::Database& database) {
    http.Get("/api/categories",
             [&](const Request&, Response& response) { give_categories(database, response); });
    http.Post("/api/categories", [&](const Request& request, Response& response) {
        database.categories().add(read_name(request, database, core::kOther));
        give_categories(database, response);
    });
    http.Put("/api/categories/:id", [&](const Request& request, Response& response) {
        const core::CategoryId id = read_id(request);
        database.categories().rename(id, read_name(request, database, id));
        give_categories(database, response);
    });
    http.Delete("/api/categories/:id", [&](const Request& request, Response& response) {
        database.categories().remove(read_id(request));
        give_categories(database, response);
    });
    http.Post("/api/categories/:id/rules", [&](const Request& request, Response& response) {
        const core::CategoryRule rule = read_rule(request, database);
        database.categories().add_rule(read_id(request), rule.kind, rule.value);
        give_categories(database, response);
    });
    http.Delete("/api/category-rules/:id", [&](const Request& request, Response& response) {
        database.categories().remove_rule(read_id(request));
        give_categories(database, response);
    });
}

}
