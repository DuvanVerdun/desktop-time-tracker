#pragma once

#include <atomic>
#include <mutex>
#include <set>
#include <string>
#include <string_view>
#include <vector>

#include "core/entries.h"
#include "core/text.h"

namespace core {

/// What the user allows to be tracked right now. App names ignore case, like Windows. Safe to use
/// from several threads.
class Controls {
  public:
    /// Starts unpaused, with these apps excluded and these words filtered.
    explicit Controls(const std::vector<std::string>& excluded_apps, bool counts_videos = true,
                      const std::vector<std::string>& title_filters = {});

    /// Replaces everything but the pause.
    void load(const std::vector<std::string>& excluded_apps, bool counts_videos,
              const std::vector<std::string>& title_filters);

    /// Tells whether tracking is paused.
    [[nodiscard]] bool paused() const;

    /// Pauses or resumes tracking.
    void set_paused(bool paused);

    /// Tells whether watching a video without touching the PC counts as active time.
    [[nodiscard]] bool counts_videos() const;

    /// Changes whether watching a video counts as active time.
    void set_counts_videos(bool counts);

    /// Tells whether a window must not be recorded, because its app is excluded or its title or
    /// address contains a filtered word.
    [[nodiscard]] bool hides(const Window& window) const;

    /// Returns the excluded apps in alphabetical order.
    [[nodiscard]] std::vector<std::string> excluded_apps() const;

    /// Stops tracking an app.
    void exclude_app(std::string_view app);

    /// Tracks an excluded app again.
    void include_app(std::string_view app);

    /// Returns the filtered words in alphabetical order. The same word appears only once.
    [[nodiscard]] std::vector<std::string> title_filters() const;

    /// Replaces the filtered words.
    void set_title_filters(const std::vector<std::string>& words);

  private:
    std::atomic<bool> paused_ = false;
    std::atomic<bool> counts_videos_ = true;
    mutable std::mutex mutex_;
    std::set<std::string, LessIgnoringCase> excluded_apps_;
    std::set<std::string, LessIgnoringCase> title_filters_;
};

}
