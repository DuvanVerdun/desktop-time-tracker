#pragma once

#include <chrono>
#include <map>
#include <mutex>
#include <optional>
#include <string>

#include "core/recorder.h"

namespace core {

/// What a browser tab shows.
struct Page {
    std::string title;
    std::string address;
};

/// What the Chrome add-on says about the page in front. Safe to use from several threads.
class BrowserPages {
  public:
    /// Longest silence before the add-on counts as gone. It reports at least every 30 seconds.
    static constexpr std::chrono::seconds kForgetAfter{100};

    /// Remembers the page in front in one Chrome profile.
    /// @param page Nothing if none of the windows the add-on can see is in front.
    void report(const std::string& profile, std::optional<Page> page, TimePoint at);

    /// Tells whether the add-on is running.
    [[nodiscard]] bool connected(TimePoint now) const;

    /// Adds the page to a sample of Chrome. If the add-on runs but sees no window in front, the
    /// window is private, so the sample loses its window and is marked as hidden.
    void complete(Sample& sample) const;

  private:
    struct Report {
        std::optional<Page> page;
        TimePoint at;
    };

    [[nodiscard]] bool has_recent(TimePoint now) const;

    mutable std::mutex mutex_;
    std::map<std::string, Report> reports_;
};

}
