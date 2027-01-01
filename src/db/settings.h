#pragma once

#include <span>
#include <string>
#include <string_view>
#include <vector>

struct sqlite3;

namespace db {

/// What the user chose about recording.
class Settings {
  public:
    /// The connection must outlive this.
    explicit Settings(sqlite3* connection);

    /// Tells whether watching a video counts as active time. True until it is changed.
    [[nodiscard]] bool counts_videos() const;

    /// Remembers whether watching a video counts as active time.
    void set_counts_videos(bool counts);

    /// Returns the apps that must not be tracked.
    [[nodiscard]] std::vector<std::string> excluded_apps() const;

    /// Adds an app to the ones that must not be tracked.
    void exclude_app(std::string_view app);

    /// Allows an excluded app to be tracked again.
    void include_app(std::string_view app);

    /// Returns the words that keep a window from being saved.
    [[nodiscard]] std::vector<std::string> title_filters() const;

    /// Replaces the words that keep a window from being saved.
    void set_title_filters(std::span<const std::string> words);

  private:
    sqlite3* connection_;
};

}
