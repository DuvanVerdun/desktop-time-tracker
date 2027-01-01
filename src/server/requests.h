#pragma once

#include <httplib.h>

#include <nlohmann/json.hpp>
#include <optional>
#include <stdexcept>
#include <string>

#include "core/entries.h"

namespace server {

/// Thrown when a request can't be answered. The page shows the text to the user.
class RequestError : public std::runtime_error {
  public:
    /// @param status The HTTP status of the answer, such as 400.
    RequestError(int status, const std::string& reason);

    /// Returns the HTTP status of the answer.
    [[nodiscard]] int status() const { return status_; }

  private:
    int status_;
};

/// Removes the spaces around a text.
std::string trim(const std::string& text);

/// Reads the range between `from` and `to` in the address.
/// @throws RequestError if they are missing or not in order.
core::TimeRange read_range(const httplib::Request& request);

/// Reads every moment called `name` in the address.
/// @throws RequestError if one of them is not a number.
std::vector<core::TimePoint> read_times(const httplib::Request& request, const std::string& name);

/// Reads the id of a category or a rule from the path.
/// @throws RequestError if it can't be one.
core::CategoryId read_id(const httplib::Request& request);

/// Reads the JSON a request sends.
/// @param expected What to send, for the error.
/// @param read Turns the JSON into what the caller needs.
/// @throws RequestError if `read` doesn't find what it looks for.
template <typename Read>
auto read_body(const httplib::Request& request, const std::string& expected, const Read& read) {
    try {
        return read(nlohmann::json::parse(request.body));
    } catch (const nlohmann::json::exception&) {
        throw RequestError(httplib::StatusCode::BadRequest_400, expected);
    }
}

/// Reads one text of the JSON a request sends, without the spaces around it.
/// @throws RequestError if it is missing.
std::string read_text(const httplib::Request& request, const std::string& name);

/// Answers with JSON that the browser doesn't keep.
void reply(httplib::Response& response, const nlohmann::json& body);

/// Answers that something went wrong.
void refuse(httplib::Response& response, int status, const std::string& reason);

}
