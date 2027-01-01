#pragma once

#include <filesystem>

#include "core/browser_pages.h"
#include "core/controls.h"
#include "core/recorder.h"
#include "db/backups.h"
#include "db/database.h"

namespace httplib {
class Server;
}

namespace server {

/// The only request that the Chrome add-on may send.
inline constexpr const char* kPagePath = "/api/page";

/// Answers what was recorded: the timeline, totals and search. Everything must outlive the server.
void add_history_routes(httplib::Server& http, const db::Database& database);

/// Changes what was recorded: categories of entries, labels and deleting time. Everything must
/// outlive the server.
void add_edit_routes(httplib::Server& http, db::Database& database, db::Backups& backups,
                     core::Recorder& recorder);

/// Reads and changes the categories and their rules. The database must outlive the server.
void add_category_routes(httplib::Server& http, db::Database& database);

/// Reads and changes what is recorded from now on. Everything must outlive the server.
/// @param add_on_folder Where the Chrome add-on is, to tell the user.
void add_tracking_routes(httplib::Server& http, db::Settings& settings, core::Controls& controls,
                         core::BrowserPages& pages, const std::filesystem::path& add_on_folder);

/// Moves all the data in or out: export, import and backups. Everything must outlive the server.
/// @param activitywatch_port Where ActivityWatch answers.
void add_data_routes(httplib::Server& http, db::Database& database, db::Backups& backups,
                     core::Controls& controls, core::Recorder& recorder, int activitywatch_port);

}
