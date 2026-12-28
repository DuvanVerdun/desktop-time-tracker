#pragma once

#include <atomic>
#include <mutex>
#include <set>
#include <string>
#include <string_view>
#include <vector>

namespace core {

/// What the user allows to be tracked right now. Safe to use from several threads.
class Controls {
  public:
    /// Starts unpaused, with these apps excluded.
    explicit Controls(const std::vector<std::string>& excluded_apps);

    /// Tells whether tracking is paused.
    [[nodiscard]] bool paused() const;

    /// Pauses or resumes tracking.
    void set_paused(bool paused);

    /// Tells whether an app must not be tracked.
    [[nodiscard]] bool excludes(std::string_view app) const;

    /// Returns the excluded apps in alphabetical order.
    [[nodiscard]] std::vector<std::string> excluded_apps() const;

    /// Stops tracking an app.
    void exclude_app(std::string_view app);

    /// Tracks an excluded app again.
    void include_app(std::string_view app);

  private:
    std::atomic<bool> paused_ = false;
    mutable std::mutex mutex_;
    std::set<std::string, std::less<>> excluded_apps_;
};

}
