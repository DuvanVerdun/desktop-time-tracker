#include "server/server.h"

#include <httplib.h>

#include <stdexcept>
#include <string>
#include <thread>

#include "core/text.h"
#include "server/requests.h"
#include "server/routes.h"

namespace server {
namespace {

constexpr const char* kThisPc = "127.0.0.1";

/// The address Chrome gives our add-on. It follows from the `key` in its manifest.
constexpr const char* kAddOn = "chrome-extension://pnbkchppbgkiacphmjdjdpjahlchjhaf";

}

class Server::Implementation {
  public:
    Implementation(db::Database& database, db::Backups& backups, core::Controls& controls,
                   core::Recorder& recorder, core::BrowserPages& pages,
                   const std::filesystem::path& web_folder, int port, int activitywatch_port) {
        add_guards();
        add_history_routes(http_, database);
        add_edit_routes(http_, database, backups, recorder);
        add_category_routes(http_, database);
        add_tracking_routes(http_, database.settings(), controls, pages,
                            web_folder.parent_path() / "extension");
        add_data_routes(http_, database, backups, controls, recorder, activitywatch_port);
        http_.set_mount_point("/", core::to_utf8(web_folder));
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
            } catch (const RequestError& problem) {
                refuse(response, problem.status(), problem.what());
            } catch (const std::exception& problem) {
                refuse(response, httplib::StatusCode::InternalServerError_500, problem.what());
            }
        });
    }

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
