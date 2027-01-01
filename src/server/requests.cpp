#include "server/requests.h"

#include <charconv>
#include <memory>

namespace server {
namespace {

using nlohmann::json;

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

}

RequestError::RequestError(int status, const std::string& reason)
    : std::runtime_error(reason), status_(status) {}

std::string trim(const std::string& text) {
    constexpr const char* kSpaces = " \t";
    const std::size_t start = text.find_first_not_of(kSpaces);
    return start == std::string::npos
               ? std::string{}
               : text.substr(start, text.find_last_not_of(kSpaces) - start + 1);
}

core::TimeRange read_range(const httplib::Request& request) {
    const auto from = parse_time(request.get_param_value("from"));
    const auto to = parse_time(request.get_param_value("to"));
    if (!from || !to || *from >= *to) {
        throw RequestError(httplib::StatusCode::BadRequest_400,
                           "Send from and to in milliseconds, with from before to.");
    }
    return {.start = *from, .end = *to};
}

std::vector<core::TimePoint> read_times(const httplib::Request& request, const std::string& name) {
    std::vector<core::TimePoint> times;
    for (std::size_t index = 0; index < request.get_param_value_count(name); ++index) {
        const auto time = parse_time(request.get_param_value(name, index));
        if (!time) {
            throw RequestError(httplib::StatusCode::BadRequest_400,
                               "Send " + name + " in milliseconds.");
        }
        times.push_back(*time);
    }
    return times;
}

core::CategoryId read_id(const httplib::Request& request) {
    const auto id = parse_number(request.path_params.at("id"));
    if (!id || *id <= 0) {
        throw RequestError(httplib::StatusCode::BadRequest_400,
                           "Send the id of a category or a rule.");
    }
    return *id;
}

std::string read_text(const httplib::Request& request, const std::string& name) {
    return read_body(request, "Send a text called " + name + ".",
                     [&](const json& body) { return trim(body.at(name).get<std::string>()); });
}

void reply(httplib::Response& response, const json& body) {
    response.set_header("Cache-Control", "no-store");
    response.set_content(body.dump(-1, ' ', false, json::error_handler_t::replace),
                         "application/json");
}

void refuse(httplib::Response& response, int status, const std::string& reason) {
    response.status = status;
    reply(response, {{"error", reason}});
}

}
