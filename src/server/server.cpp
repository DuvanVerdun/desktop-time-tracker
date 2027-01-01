#include "server/server.h"

#include <httplib.h>

#include <algorithm>
#include <array>
#include <charconv>
#include <chrono>
#include <format>
#include <functional>
#include <nlohmann/json.hpp>
#include <optional>
#include <ranges>
#include <stdexcept>
#include <string>
#include <thread>

#include "core/app_name.h"
#include "core/categories.h"
#include "core/search.h"
#include "core/text.h"
#include "core/timeline.h"
#include "core/totals.h"
#include "core/website.h"
#include "server/export.h"

namespace server {
namespace {

using nlohmann::json;

constexpr const char* kThisPc = "127.0.0.1";

/// The address Chrome gives our add-on. It follows from the `key` in its manifest.
constexpr const char* kAddOn = "chrome-extension://pnbkchppbgkiacphmjdjdpjahlchjhaf";
constexpr const char* kPagePath = "/api/page";

constexpr core::TimeRange kAllTime{.start = core::TimePoint::min(), .end = core::TimePoint::max()};
constexpr int kResultsShown = 50;
constexpr int kTitlesShown = 10;
constexpr std::chrono::days kImportedDays{30};

std::int64_t to_ms(core::TimePoint time) { return time.time_since_epoch().count(); }

core::TimePoint current_time() {
    return std::chrono::floor<std::chrono::milliseconds>(std::chrono::system_clock::now());
}

std::string to_utf8(const std::filesystem::path& path) {
    const std::u8string text = path.u8string();
    return {text.begin(), text.end()};
}

std::string trim(const std::string& text) {
    const std::size_t start = text.find_first_not_of(" \t");
    return start == std::string::npos
               ? std::string{}
               : text.substr(start, text.find_last_not_of(" \t") - start + 1);
}

std::optional<std::int64_t> parse_number(const std::string& text) {
    std::int64_t number = 0;
    const char* end = std::to_address(text.end());
    const auto result = std::from_chars(text.data(), end, number);
    if (text.empty() || result.ec != std::errc{} || result.ptr != end) {
        return std::nullopt;
    }
    return number;
}

std::optional<core::TimePoint> parse_time(const std::string& text) {
    const auto ms = parse_number(text);
    return ms ? std::optional(core::TimePoint{std::chrono::milliseconds{*ms}}) : std::nullopt;
}

json to_json(const core::Category& category) {
    json rules = json::array();
    for (const core::CategoryRule& rule : category.rules) {
        rules.push_back(
            {{"id", rule.id}, {"kind", core::to_text(rule.kind)}, {"value", rule.value}});
    }
    return {{"id", category.id}, {"name", category.name}, {"rules", std::move(rules)}};
}

/// Reads a text of a JSON request, or returns nothing if it is missing or empty.
std::optional<std::string> read_text(const httplib::Request& request, const char* name) {
    const json body = json::parse(request.body, nullptr, false);
    if (!body.is_object() || !body.value(name, json{}).is_string()) {
        return std::nullopt;
    }
    std::string text = trim(body.at(name).get<std::string>());
    return text.empty() ? std::nullopt : std::optional(std::move(text));
}

/// Thrown when a request can't be understood. Its text tells what to send instead.
class BadRequest : public std::runtime_error {
  public:
    using std::runtime_error::runtime_error;
};

core::CategoryId read_id(const httplib::Request& request) {
    const auto id = parse_number(request.path_params.at("id"));
    if (!id || *id <= core::kOther) {
        throw BadRequest("Send the id of a category or a rule.");
    }
    return *id;
}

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

json to_json(const core::PlaceTotal& total) {
    return {{"app", total.app},
            {"name", core::app_name(total.app)},
            {"website", total.website},
            {"total", total.total.count()}};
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

void reply(httplib::Response& response, const json& body) {
    response.set_header("Cache-Control", "no-store");
    response.set_content(body.dump(-1, ' ', false, json::error_handler_t::replace),
                         "application/json");
}

/// Gives a file that the browser saves instead of showing.
void send_file(httplib::Response& response, const char* extension, const char* type,
               const std::string& content) {
    const auto today = std::chrono::floor<std::chrono::days>(
        std::chrono::current_zone()->to_local(current_time()));
    response.set_header(
        "Content-Disposition",
        std::format("attachment; filename=\"dayscreen-{:%F}.{}\"", today, extension));
    response.set_header("Cache-Control", "no-store");
    response.set_content(content, type);
}

/// Returns what separates the columns of a CSV file in the language of Windows.
char read_list_separator() {
    std::array<wchar_t, 4> text{};
    const int length = GetLocaleInfoEx(LOCALE_NAME_USER_DEFAULT, LOCALE_SLIST, text.data(),
                                       static_cast<int>(text.size()));
    return length > 0 && text.front() == L';' ? ';' : ',';
}

void refuse(httplib::Response& response, int status, const char* reason) {
    response.status = status;
    reply(response, {{"error", reason}});
}

std::optional<core::TimeRange> read_range(const httplib::Request& request,
                                          httplib::Response& response) {
    const auto from = parse_time(request.get_param_value("from"));
    const auto to = parse_time(request.get_param_value("to"));
    if (!from || !to || *from >= *to) {
        refuse(response, httplib::StatusCode::BadRequest_400,
               "Send from and to in milliseconds, with from before to.");
        return std::nullopt;
    }
    return core::TimeRange{.start = *from, .end = *to};
}

}

class Server::Implementation {
  public:
    Implementation(db::Database& database, db::Backups& backups, core::Controls& controls,
                   core::Recorder& recorder, core::BrowserPages& pages,
                   const std::filesystem::path& web_folder, int port, int activitywatch_port)
        : database_(&database),
          backups_(&backups),
          controls_(&controls),
          recorder_(&recorder),
          pages_(&pages),
          add_on_folder_(web_folder.parent_path() / "extension"),
          activitywatch_port_(activitywatch_port) {
        add_guards();
        add_routes();
        http_.set_mount_point("/", to_utf8(web_folder));
        http_.set_socket_options([](socket_t socket) {
            const BOOL exclusive = TRUE;
            setsockopt(socket, SOL_SOCKET, SO_EXCLUSIVEADDRUSE,
                       reinterpret_cast<const char*>(&exclusive), sizeof(exclusive));
        });
        port_ = port == 0 ? http_.bind_to_any_port(kThisPc) : port;
        if (port_ < 0 || (port != 0 && !http_.bind_to_port(kThisPc, port))) {
            throw std::runtime_error("Port " + std::to_string(port) +
                                     " is already used by another program.");
        }
        thread_ = std::jthread([this] { http_.listen_after_bind(); });
        http_.wait_until_ready();
    }

    ~Implementation() { http_.stop(); }

    Implementation(const Implementation&) = delete;
    Implementation& operator=(const Implementation&) = delete;
    Implementation(Implementation&&) = delete;
    Implementation& operator=(Implementation&&) = delete;

    [[nodiscard]] int port() const { return port_; }

  private:
    [[nodiscard]] bool is_own_address(const std::string& address) const {
        const std::string port = ":" + std::to_string(port_);
        return address == kThisPc + port || address == "localhost" + port;
    }

    [[nodiscard]] bool is_trusted(const httplib::Request& request) const {
        const std::string origin = request.get_header_value("Origin");
        if (origin == kAddOn) {
            return request.path == kPagePath && is_own_address(request.get_header_value("Host"));
        }
        const std::string scheme = "http://";
        return is_own_address(request.get_header_value("Host")) &&
               (origin.empty() ||
                (origin.starts_with(scheme) && is_own_address(origin.substr(scheme.size()))));
    }

    void add_guards() {
        http_.set_default_headers({{"Content-Security-Policy",
                                    "default-src 'self'; style-src 'self' 'unsafe-inline'; "
                                    "frame-ancestors 'none'"},
                                   {"X-Content-Type-Options", "nosniff"}});
        http_.set_pre_routing_handler(
            [this](const httplib::Request& request, httplib::Response& response) {
                if (is_trusted(request)) {
                    return httplib::Server::HandlerResponse::Unhandled;
                }
                refuse(response, httplib::StatusCode::Forbidden_403,
                       "Only the time tracker page can use this.");
                return httplib::Server::HandlerResponse::Handled;
            });
        http_.set_exception_handler([](const httplib::Request&, httplib::Response& response,
                                       const std::exception_ptr& error) {
            try {
                std::rethrow_exception(error);
            } catch (const BadRequest& problem) {
                refuse(response, httplib::StatusCode::BadRequest_400, problem.what());
            } catch (const std::exception& problem) {
                refuse(response, httplib::StatusCode::InternalServerError_500, problem.what());
            }
        });
    }

    void add_routes() {
        http_.Get("/api/timeline", [this](const auto& request, auto& response) {
            give_timeline(request, response);
        });
        http_.Get("/api/totals",
                  [this](const auto& request, auto& response) { give_totals(request, response); });
        http_.Get("/api/active-time", [this](const auto& request, auto& response) {
            give_active_time(request, response);
        });
        http_.Post("/api/import-activitywatch",
                   [this](const auto&, auto& response) { import_activitywatch(response); });
        http_.Get("/api/status", [this](const auto&, auto& response) { give_status(response); });
        add_switch("/api/paused", "paused", [this](bool paused) { controls_->set_paused(paused); });
        add_switch("/api/count-videos", "countVideos", [this](bool counts) {
            database_->set_counts_videos(counts);
            controls_->set_counts_videos(counts);
        });
        http_.Put(kPagePath,
                  [this](const auto& request, auto& response) { save_page(request, response); });
        http_.Put("/api/title-filters", [this](const auto& request, auto& response) {
            change_title_filters(request, response);
        });
        add_category_routes();
        add_history_routes();
        add_file_routes();
        http_.Put("/api/excluded-apps/:app", [this](const auto& request, auto& response) {
            const std::string& app = request.path_params.at("app");
            database_->exclude_app(app);
            controls_->exclude_app(app);
            give_status(response);
        });
        http_.Delete("/api/excluded-apps/:app", [this](const auto& request, auto& response) {
            const std::string& app = request.path_params.at("app");
            database_->include_app(app);
            controls_->include_app(app);
            give_status(response);
        });
    }

    void add_category_routes() {
        http_.Get("/api/categories",
                  [this](const auto&, auto& response) { give_categories(response); });
        http_.Post("/api/categories", [this](const auto& request, auto& response) {
            save_category(request, response, core::kOther);
        });
        http_.Put("/api/categories/:id", [this](const auto& request, auto& response) {
            save_category(request, response, read_id(request));
        });
        http_.Delete("/api/categories/:id", [this](const auto& request, auto& response) {
            database_->delete_category(read_id(request));
            give_categories(response);
        });
        http_.Post("/api/categories/:id/rules",
                   [this](const auto& request, auto& response) { add_rule(request, response); });
        http_.Delete("/api/category-rules/:id", [this](const auto& request, auto& response) {
            database_->delete_rule(read_id(request));
            give_categories(response);
        });
    }

    void add_history_routes() {
        http_.Get("/api/search",
                  [this](const auto& request, auto& response) { give_results(request, response); });
        http_.Put("/api/entry-categories", [this](const auto& request, auto& response) {
            choose_categories(request, response);
        });
        http_.Put("/api/away-label", [this](const auto& request, auto& response) {
            if (const auto range = read_range(request, response)) {
                database_->set_away_label(
                    {.range = *range, .text = read_text(request, "label").value_or("")});
                reply(response, json::object());
            }
        });
        http_.Delete("/api/entries", [this](const auto& request, auto& response) {
            if (const auto range = read_range(request, response)) {
                recorder_->change_history([&] { database_->delete_range(*range); });
                backups_->delete_range(*range);
                reply(response, json::object());
            }
        });
    }

    void add_file_routes() {
        http_.Get("/api/export/csv", [this](const auto&, auto& response) {
            send_file(response, "csv", "text/csv",
                      to_csv(read_blocks(kAllTime), database_->categories(),
                             *std::chrono::current_zone(), read_list_separator()));
        });
        http_.Get("/api/export/json", [this](const auto&, auto& response) {
            send_file(response, "json", "application/json",
                      to_json_file(read_blocks(kAllTime), database_->categories()));
        });
        http_.Get("/api/backups", [this](const auto&, auto& response) { give_backups(response); });
        http_.Post("/api/backups/:name/restore", [this](const auto& request, auto& response) {
            restore(request.path_params.at("name"), response);
        });
    }

    void add_switch(const char* path, const char* name, std::function<void(bool)> change) {
        http_.Put(path,
                  [this, name, change = std::move(change)](const auto& request, auto& response) {
                      const json body = json::parse(request.body, nullptr, false);
                      if (!body.is_object() || !body.value(name, json{}).is_boolean()) {
                          refuse(response, httplib::StatusCode::BadRequest_400,
                                 ("Send {\"" + std::string(name) + "\": true} or false.").c_str());
                          return;
                      }
                      change(body.value(name, false));
                      give_status(response);
                  });
    }

    [[nodiscard]] std::vector<core::Block> read_blocks(const core::TimeRange& range) const {
        std::vector<core::Block> blocks = core::build_timeline(
            range, database_->windows(range), database_->afk(range), database_->watching(range));
        core::Categorizer(database_->categories()).categorize(blocks);
        core::add_labels(blocks, database_->away_labels(range));
        return blocks;
    }

    void give_timeline(const httplib::Request& request, httplib::Response& response) const {
        const auto range = read_range(request, response);
        if (!range) {
            return;
        }
        json blocks = json::array();
        for (const core::Block& block : read_blocks(*range)) {
            blocks.push_back(to_json(block));
        }
        reply(response, {{"blocks", std::move(blocks)}});
    }

    void give_totals(const httplib::Request& request, httplib::Response& response) const {
        const auto range = read_range(request, response);
        if (!range) {
            return;
        }
        const std::vector<core::Block> blocks = read_blocks(*range);
        json categories = json::array();
        for (const core::CategoryTotal& total : core::total_per_category(blocks)) {
            categories.push_back({{"id", total.category}, {"total", total.total.count()}});
        }
        json places = json::array();
        for (const core::PlaceTotal& total : core::total_per_place(blocks)) {
            places.push_back(to_json(total));
        }
        json titles = json::array();
        for (const core::TitleTotal& total :
             std::views::take(core::total_per_title(blocks), kTitlesShown)) {
            titles.push_back(to_json(total.place));
            titles.back().emplace("title", total.title);
        }
        reply(response, {{"places", std::move(places)},
                         {"titles", std::move(titles)},
                         {"categories", std::move(categories)}});
    }

    /// Gives the active time of a range, or null if tracking had not started when it began.
    void give_active_time(const httplib::Request& request, httplib::Response& response) const {
        const auto range = read_range(request, response);
        if (!range) {
            return;
        }
        const auto first = database_->first_entry();
        const bool is_known = first && *first <= range->start;
        const auto total = core::total_active(read_blocks(*range));
        reply(response, {{"total", is_known ? json(total.count()) : json(nullptr)}});
    }

    void import_activitywatch(httplib::Response& response) {
        const core::TimePoint now = current_time();
        const core::TimeRange range{.start = now - kImportedDays,
                                    .end = database_->first_entry().value_or(now)};
        if (range.start >= range.end) {
            reply(response, {{"imported", 0}});
            return;
        }
        try {
            activitywatch::History history =
                activitywatch::read_history(range, activitywatch_port_);
            std::erase_if(history.windows, [this](const core::WindowEntry& entry) {
                return controls_->hides(entry.window);
            });
            recorder_->change_history(
                [&] { database_->add_history(history.windows, history.afk); });
            reply(response, {{"imported", history.windows.size()}});
        } catch (const activitywatch::ReadError& error) {
            refuse(response, httplib::StatusCode::BadGateway_502, error.what());
        }
    }

    void save_page(const httplib::Request& request, httplib::Response& response) {
        const json body = json::parse(request.body, nullptr, false);
        try {
            std::optional<core::Page> page;
            if (const json& shown = body.at("page"); !shown.is_null()) {
                page = {.title = shown.at("title").get<std::string>(),
                        .address = shown.at("address").get<std::string>()};
            }
            pages_->report(body.at("profile").get<std::string>(), std::move(page), current_time());
            reply(response, json::object());
        } catch (const json::exception&) {
            refuse(response, httplib::StatusCode::BadRequest_400,
                   "Send a profile, and a page with a title and an address, or null.");
        }
    }

    void change_title_filters(const httplib::Request& request, httplib::Response& response) {
        const json body = json::parse(request.body, nullptr, false);
        try {
            std::vector<std::string> words;
            for (const json& word : body.at("titleFilters")) {
                words.push_back(trim(word.get<std::string>()));
            }
            std::erase(words, "");
            database_->set_title_filters(words);
            controls_->set_title_filters(words);
            give_status(response);
        } catch (const json::exception&) {
            refuse(response, httplib::StatusCode::BadRequest_400,
                   R"(Send {"titleFilters": ["word"]}.)");
        }
    }

    void give_results(const httplib::Request& request, httplib::Response& response) const {
        const auto found =
            core::search(request.get_param_value("words"), database_->windows(kAllTime),
                         database_->afk(kAllTime), database_->away_labels(kAllTime));
        json results = json::array();
        for (const core::SearchResult& result : std::views::take(found.results, kResultsShown)) {
            results.push_back({{"window", to_json(result.window)},
                               {"label", result.label},
                               {"total", result.total.count()},
                               {"start", to_ms(result.last.start)},
                               {"end", to_ms(result.last.end)}});
        }
        json totals = json::array();
        for (std::size_t index = 0; index < request.get_param_value_count("since"); ++index) {
            const auto since = parse_time(request.get_param_value("since", index));
            if (!since) {
                refuse(response, httplib::StatusCode::BadRequest_400,
                       "Send since in milliseconds.");
                return;
            }
            totals.push_back(core::total_since(*since, found.stretches).count());
        }
        reply(response, {{"results", std::move(results)},
                         {"found", found.results.size()},
                         {"totals", std::move(totals)}});
    }

    void choose_categories(const httplib::Request& request, httplib::Response& response) {
        try {
            std::vector<core::CategoryChoice> choices;
            const json body = json::parse(request.body);
            for (const json& choice : body.at("choices")) {
                const json& category = choice.at("category");
                choices.push_back(
                    {.entry = choice.at("entry").get<core::EntryId>(),
                     .category = category.is_null()
                                     ? std::nullopt
                                     : std::optional(category.get<core::CategoryId>())});
            }
            json previous = json::array();
            for (const core::CategoryChoice& choice : database_->choose_categories(choices)) {
                previous.push_back(
                    {{"entry", choice.entry},
                     {"category", choice.category ? json(*choice.category) : json(nullptr)}});
            }
            reply(response, {{"previous", std::move(previous)}});
        } catch (const json::exception&) {
            refuse(response, httplib::StatusCode::BadRequest_400,
                   "Send choices, each with an entry and a category or null.");
        }
    }

    void give_categories(httplib::Response& response) const {
        json categories = json::array();
        for (const core::Category& category : database_->categories()) {
            categories.push_back(to_json(category));
        }
        reply(response, {{"categories", std::move(categories)}});
    }

    /// Renames a category, or makes a new one if the id is `kOther`.
    void save_category(const httplib::Request& request, httplib::Response& response,
                       core::CategoryId id) {
        const auto name = read_text(request, "name");
        if (!name) {
            refuse(response, httplib::StatusCode::BadRequest_400, "Write a name.");
            return;
        }
        const std::string folded = core::fold_case(*name);
        const std::vector<core::Category> categories = database_->categories();
        const bool is_taken =
            folded == "other" ||
            std::ranges::any_of(categories, [&](const core::Category& category) {
                return category.id != id && core::fold_case(category.name) == folded;
            });
        if (is_taken) {
            refuse(response, httplib::StatusCode::Conflict_409,
                   "There is already a category with that name.");
            return;
        }
        if (id == core::kOther) {
            database_->add_category(*name);
        } else {
            database_->rename_category(id, *name);
        }
        give_categories(response);
    }

    void add_rule(const httplib::Request& request, httplib::Response& response) {
        std::vector<std::string> apps = database_->recorded_apps();
        for (const core::Category& category : database_->categories()) {
            for (const core::CategoryRule& rule : category.rules) {
                if (rule.kind == core::RuleKind::App) {
                    apps.push_back(rule.value);
                }
            }
        }
        const core::CategoryRule rule =
            core::guess_rule(read_text(request, "value").value_or(""), apps);
        if (rule.value.empty()) {
            refuse(response, httplib::StatusCode::BadRequest_400,
                   "Write an app, a site or a word.");
            return;
        }
        database_->add_rule(read_id(request), rule.kind, rule.value);
        give_categories(response);
    }

    void give_backups(httplib::Response& response) const {
        reply(response, {{"names", backups_->names()}, {"problem", backups_->problem()}});
    }

    void restore(const std::string& name, httplib::Response& response) {
        bool found = false;
        recorder_->change_history([&] {
            found = backups_->restore(name);
            controls_->load(database_->excluded_apps(), database_->counts_videos(),
                            database_->title_filters());
        });
        if (!found) {
            refuse(response, httplib::StatusCode::NotFound_404, "This backup is gone.");
            return;
        }
        give_backups(response);
    }

    void give_status(httplib::Response& response) const {
        reply(response, {{"paused", controls_->paused()},
                         {"countVideos", controls_->counts_videos()},
                         {"excludedApps", controls_->excluded_apps()},
                         {"titleFilters", controls_->title_filters()},
                         {"addOnConnected", pages_->connected(current_time())},
                         {"addOnFolder", to_utf8(add_on_folder_)}});
    }

    db::Database* database_;
    db::Backups* backups_;
    core::Controls* controls_;
    core::Recorder* recorder_;
    core::BrowserPages* pages_;
    std::filesystem::path add_on_folder_;
    int activitywatch_port_;
    httplib::Server http_;
    int port_ = 0;
    std::jthread thread_;
};

Server::Server(db::Database& database, db::Backups& backups, core::Controls& controls,
               core::Recorder& recorder, core::BrowserPages& pages,
               const std::filesystem::path& web_folder, int port, int activitywatch_port)
    : implementation_(std::make_unique<Implementation>(database, backups, controls, recorder, pages,
                                                       web_folder, port, activitywatch_port)) {}

Server::~Server() = default;

int Server::port() const { return implementation_->port(); }

}
