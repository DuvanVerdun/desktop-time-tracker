#pragma once

#include <atomic>
#include <mutex>
#include <set>
#include <string>
#include <string_view>
#include <vector>

#include "core/text.h"

namespace core {

/// What the user allows to be tracked right now. App names ignore case, like Windows. Safe to use
/// from several threads.
class Controls {
  public:
    /// Starts unpaused, with these apps excluded.
    explicit Controls(const std::vector<std::string>& excluded_apps, bool counts_videos = true);

    /// Tells whether tracking is paused.
    [[nodiscard]] bool paused() const;

    /// Pauses or resumes tracking.
    void set_paused(bool paused);

    /// Tells whether watching a video without touching the PC counts as active time.
    [[nodiscard]] bool counts_videos() const;

    /// Changes whether watching a video counts as active time.
    void set_counts_videos(bool counts);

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
    std::atomic<bool> counts_videos_;
    mutable std::mutex mutex_;
    std::set<std::string, LessIgnoringCase> excluded_apps_;
};

}
