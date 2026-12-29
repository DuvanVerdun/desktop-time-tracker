#include "activitywatch/history.h"

#include <httplib.h>

#include <algorithm>
#include <chrono>
#include <cmath>
#include <format>
#include <nlohmann/json.hpp>
#include <sstream>
#include <string>

namespace activitywatch {
namespace {

using nlohmann::json;

constexpr std::chrono::seconds kLongestAnswer{60};
constexpr const char* kWindowType = "currentwindow";
constexpr const char* kAfkType = "afkstatus";

json get(httplib::Client& client, const std::string& path) {
    const httplib::Result result = client.Get(path);
    if (!result) {
        throw ReadError("ActivityWatch isn't running. Open it and try again.");
    }
    if (result->status != httplib::StatusCode::OK_200) {
        throw ReadError("ActivityWatch answered with error " + std::to_string(result->status) +
                        ".");
    }
    return json::parse(result->body);
}

core::TimePoint read_time(const std::string& text) {
    std::istringstream stream(text);
    std::chrono::sys_time<std::chrono::microseconds> time;
    stream >> std::chrono::parse("%FT%T%Ez", time);
    if (stream.fail()) {
        throw ReadError("ActivityWatch sent a time that can't be read.");
    }
    return std::chrono::floor<std::chrono::milliseconds>(time);
}

core::TimeRange read_range(const json& event) {
    const core::TimePoint start = read_time(event.at("timestamp").get<std::string>());
    const std::chrono::duration<double> length{event.at("duration").get<double>()};
    return {.start = start, .end = start + std::chrono::round<std::chrono::milliseconds>(length)};
}

std::string events_path(const std::string& bucket, const core::TimeRange& range) {
    return std::format("/api/0/buckets/{}/events?limit=-1&start={:%FT%TZ}&end={:%FT%TZ}",
                       httplib::encode_uri_component(bucket), range.start, range.end);
}

void remove_overlaps(std::vector<core::WindowEntry>& windows) {
    std::ranges::sort(windows, {},
                      [](const core::WindowEntry& entry) { return entry.range.start; });
    for (std::size_t next = 1; next < windows.size(); ++next) {
        core::TimePoint& end = windows.at(next - 1).range.end;
        end = std::min(end, windows.at(next).range.start);
    }
    std::erase_if(windows, [](const core::WindowEntry& entry) {
        return entry.range.start >= entry.range.end;
    });
}

History read_buckets(httplib::Client& client, const core::TimeRange& range) {
    History history;
    const json buckets = get(client, "/api/0/buckets/");
    for (const auto& [id, bucket] : buckets.items()) {
        const auto type = bucket.at("type").get<std::string>();
        if (type != kWindowType && type != kAfkType) {
            continue;
        }
        for (const json& event : get(client, events_path(id, range))) {
            const auto part = core::overlap(range, read_range(event));
            const json& data = event.at("data");
            if (part && type == kWindowType) {
                history.windows.push_back({.range = *part,
                                           .window = {.app = data.at("app").get<std::string>(),
                                                      .title = data.value("title", "")}});
            } else if (part && data.at("status") == "afk") {
                history.afk.push_back(*part);
            }
        }
    }
    remove_overlaps(history.windows);
    std::ranges::sort(history.afk, {}, &core::TimeRange::start);
    return history;
}

}

History read_history(const core::TimeRange& range, int port) {
    httplib::Client client("127.0.0.1", port);
    client.set_read_timeout(kLongestAnswer);
    try {
        return read_buckets(client, range);
    } catch (const json::exception&) {
        throw ReadError("ActivityWatch sent an answer that can't be read.");
    }
}

}
