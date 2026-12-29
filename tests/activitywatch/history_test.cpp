#include "activitywatch/history.h"

#include <gtest/gtest.h>
#include <httplib.h>

#include <map>
#include <string>
#include <thread>

namespace activitywatch {
namespace {

core::TimePoint at(int seconds) { return core::TimePoint{std::chrono::seconds{seconds}}; }

core::TimeRange range(int start, int end) { return {.start = at(start), .end = at(end)}; }

class HistoryTest : public testing::Test {
  protected:
    void SetUp() override {
        fake_.Get("/api/0/buckets/", [this](const auto&, auto& response) {
            response.set_content(buckets, "application/json");
        });
        fake_.Get("/api/0/buckets/:id/events", [this](const auto& request, auto& response) {
            EXPECT_EQ(request.get_param_value("start"), "1970-01-01T00:00:10.000Z");
            response.set_content(events.at(request.path_params.at("id")), "application/json");
        });
        port_ = fake_.bind_to_any_port("127.0.0.1");
        thread_ = std::jthread([this] { fake_.listen_after_bind(); });
        fake_.wait_until_ready();
    }

    void TearDown() override { fake_.stop(); }

    [[nodiscard]] int port() const { return port_; }

    std::string buckets = R"({
        "windows": {"type": "currentwindow"},
        "away": {"type": "afkstatus"},
        "other": {"type": "general.stopwatch"}
    })";
    std::map<std::string, std::string> events{{"windows", "[]"}, {"away", "[]"}};

  private:
    httplib::Server fake_;
    int port_ = 0;
    std::jthread thread_;
};

TEST_F(HistoryTest, ReadsWindowsWithoutOverlapsAndCutsThemToTheRange) {
    events["windows"] = R"([
        {"timestamp": "1970-01-01T00:00:30.500000+00:00", "duration": 100.0,
         "data": {"app": "b.exe", "title": "B"}},
        {"timestamp": "1970-01-01T00:00:05+00:00", "duration": 27.25,
         "data": {"app": "a.exe", "title": "Año"}},
        {"timestamp": "1970-01-01T00:00:31+00:00", "duration": 0.0,
         "data": {"app": "short.exe", "title": ""}}
    ])";

    const History history = read_history(range(10, 60), port());

    const core::TimePoint change = at(30) + std::chrono::milliseconds{500};
    EXPECT_EQ(history.windows,
              (std::vector<core::WindowEntry>{{.range = {.start = at(10), .end = change},
                                               .window = {.app = "a.exe", .title = "Año"}},
                                              {.range = {.start = change, .end = at(60)},
                                               .window = {.app = "b.exe", .title = "B"}}}));
}

TEST_F(HistoryTest, ReadsOnlyTheTimeAway) {
    events["away"] = R"([
        {"timestamp": "1970-01-01T00:00:40+00:00", "duration": 5, "data": {"status": "afk"}},
        {"timestamp": "1970-01-01T00:00:20+00:00", "duration": 20, "data": {"status": "not-afk"}},
        {"timestamp": "1970-01-01T00:00:12+00:00", "duration": 8, "data": {"status": "afk"}}
    ])";

    EXPECT_EQ(read_history(range(10, 60), port()).afk, (std::vector{range(12, 20), range(40, 45)}));
}

TEST_F(HistoryTest, ReportsAnswersItCannotRead) {
    for (const std::string answer :
         {"nonsense", R"([{"timestamp": "yesterday", "duration": 1}])", R"([{"duration": 1}])"}) {
        events["windows"] = answer;
        EXPECT_THROW(read_history(range(10, 60), port()), ReadError) << answer;
    }
}

}
}
