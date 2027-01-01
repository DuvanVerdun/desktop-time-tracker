#pragma once

#include <gtest/gtest.h>
#include <httplib.h>

#include <filesystem>
#include <nlohmann/json.hpp>
#include <string>

#include "server/server.h"

namespace server {

/// Returns a range between two times in milliseconds.
inline core::TimeRange range(int start, int end) {
    return {.start = core::TimePoint{std::chrono::milliseconds{start}},
            .end = core::TimePoint{std::chrono::milliseconds{end}}};
}

/// A server with an empty database in memory, and a client that talks to it.
class ServerTest : public testing::Test {
  protected:
    static nlohmann::json body_of(const httplib::Result& result) {
        return result ? nlohmann::json::parse(result->body) : nlohmann::json{};
    }

    static int status_of(const httplib::Result& result) { return result ? result->status : 0; }

    void SetUp() override { std::filesystem::remove_all(backup_folder); }
    void TearDown() override { std::filesystem::remove_all(backup_folder); }

    db::Database database{":memory:"};
    std::filesystem::path backup_folder =
        std::filesystem::temp_directory_path() / "tracker server backups" /
        testing::UnitTest::GetInstance()->current_test_info()->name();
    db::Backups backups{database, backup_folder};
    core::Controls controls{{"secret.exe"}};
    core::Recorder recorder{database.entries(), controls};
    core::BrowserPages pages;
    Server server{database, backups, controls, recorder, pages, "app/no-page-here", 0};
    httplib::Client client{"127.0.0.1", server.port()};
};

}
