#include "server/server.h"

#include <httplib.h>

#include <charconv>
#include <chrono>
#include <functional>
#include <nlohmann/json.hpp>
#include <optional>
#include <stdexcept>
#include <string>
#include <thread>

#include "core/app_name.h"
#include "core/timeline.h"
#include "core/totals.h"
#include "core/website.h"

namespace server {
namespace {

using nlohmann::json;

constexpr const char* kThisPc = "127.0.0.1";

/// The address Chrome gives our add-on. It follows from the `key` in its manifest.
constexpr const char* kAddOn = "chrome-extension://pnbkchppbgkiacphmjdjdpjahlchjhaf";
constexpr const char* kPagePath = "/api/page";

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

std::optional<core::TimePoint> read_time(const httplib::Request& request, const char* name) {
    const std::string text = request.get_param_value(name);
    std::int64_t ms = 0;
    const char* end = std::to_address(text.end());
    const auto result = std::from_chars(text.data(), end, ms);
    if (text.empty() || result.ec != std::errc{} || result.ptr != end) {
        return std::nullopt;
    }
    return core::TimePoint{std::chrono::milliseconds{ms}};
}

json to_json(const core::Block& block) {
    json window = nullptr;
    if (block.window) {
        window = {{"app", block.window->app},
                  {"name", core::app_name(block.window->app)},
                  {"title", block.window->title},
                  {"address", block.window->address},
                  {"website", core::website_of(block.window->address)}};
    }
    return {{"start", to_ms(block.range.start)},
            {"end", to_ms(block.range.end)},
            {"window", std::move(window)},
            {"watching", block.watching}};
}

void reply(httplib::Response& response, const json& body) {
    response.set_header("Cache-Control", "no-store");
    response.set_content(body.dump(), "application/json");
}

void refuse(httplib::Response& response, int status, const char* reason) {
    response.status = status;
    reply(response, {{"error", reason}});
}

std::optional<core::TimeRange> read_range(const httplib::Request& request,
                                          httplib::Response& response) {
    const auto from = read_time(request, "from");
    const auto to = read_time(request, "to");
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
    Implementation(db::Database& database, core::Controls& controls, core::Recorder& recorder,
                   core::BrowserPages& pages, const std::filesystem::path& web_folder, int port,
                   int activitywatch_port)
        : database_(&database),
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
        return core::build_timeline(range, database_->windows(range), database_->afk(range),
                                    database_->watching(range));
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
        json places = json::array();
        for (const core::PlaceTotal& total : core::total_per_place(read_blocks(*range))) {
            places.push_back({{"app", total.app},
                              {"name", core::app_name(total.app)},
                              {"website", total.website},
                              {"total", total.total.count()}});
        }
        reply(response, {{"places", std::move(places)}});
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
            controls_->set_title_filters(std::move(words));
            give_status(response);
        } catch (const json::exception&) {
            refuse(response, httplib::StatusCode::BadRequest_400,
                   R"(Send {"titleFilters": ["word"]}.)");
        }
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
    core::Controls* controls_;
    core::Recorder* recorder_;
    core::BrowserPages* pages_;
    std::filesystem::path add_on_folder_;
    int activitywatch_port_;
    httplib::Server http_;
    int port_ = 0;
    std::jthread thread_;
};

Server::Server(db::Database& database, core::Controls& controls, core::Recorder& recorder,
               core::BrowserPages& pages, const std::filesystem::path& web_folder, int port,
               int activitywatch_port)
    : implementation_(std::make_unique<Implementation>(database, controls, recorder, pages,
                                                       web_folder, port, activitywatch_port)) {}

Server::~Server() = default;

int Server::port() const { return implementation_->port(); }

}
