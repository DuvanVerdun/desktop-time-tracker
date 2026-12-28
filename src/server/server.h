#pragma once

#include <filesystem>
#include <memory>

#include "core/controls.h"
#include "db/database.h"

namespace server {

/// Gives the browser page its files and data, only on this PC.
class Server {
  public:
    /// Where the page is found, unless another port is chosen.
    static constexpr int kDefaultPort = 5717;

    /// Starts answering requests on its own thread.
    /// The database and controls must outlive the server.
    /// @param web_folder The built page. The server only gives data if it doesn't exist.
    /// @param port Zero picks any free port.
    /// @throws std::runtime_error if the port is taken.
    Server(db::Database& database, core::Controls& controls,
           const std::filesystem::path& web_folder, int port = kDefaultPort);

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
