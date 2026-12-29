#pragma once

#include <filesystem>
#include <memory>

#include "activitywatch/history.h"
#include "core/browser_pages.h"
#include "core/controls.h"
#include "core/recorder.h"
#include "db/backups.h"
#include "db/database.h"

namespace server {

/// Gives the browser page its files and data, only on this PC.
class Server {
  public:
    /// Where the page is found, unless another port is chosen.
    static constexpr int kDefaultPort = 5717;

    /// Starts answering requests on its own thread.
    /// The database, backups, controls, recorder and pages must outlive the server.
    /// @param web_folder The built page. The server only gives data if it doesn't exist.
    /// @param port Zero picks any free port.
    /// @param activitywatch_port Where ActivityWatch answers.
    /// @throws std::runtime_error if the port is taken.
    Server(db::Database& database, db::Backups& backups, core::Controls& controls,
           core::Recorder& recorder, core::BrowserPages& pages,
           const std::filesystem::path& web_folder, int port = kDefaultPort,
           int activitywatch_port = activitywatch::kDefaultPort);

    /// Stops answering requests.
    ~Server();

    Server(const Server&) = delete;
    Server& operator=(const Server&) = delete;
    Server(Server&&) = delete;
    Server& operator=(Server&&) = delete;

    /// Returns the port in use.
    [[nodiscard]] int port() const;

  private:
    class Implementation;
    std::unique_ptr<Implementation> implementation_;
};

}
