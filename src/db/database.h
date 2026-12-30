#pragma once

#include <filesystem>
#include <memory>
#include <optional>
#include <span>
#include <string>
#include <string_view>
#include <vector>

#include "core/categories.h"
#include "core/entries.h"
#include "db/statement.h"

namespace db {

/// The SQLite file with everything that was tracked. Safe to use from several threads.
class Database : public core::EntryStore {
  public:
    /// Opens the file, creating or upgrading it if needed.
    /// @throws DatabaseError if the file cannot be used.
    explicit Database(const std::filesystem::path& file);

    core::EntryId add_window(const core::WindowEntry& entry) override;
    void set_window_end(core::EntryId id, core::TimePoint end) override;
    core::EntryId add_afk(const core::TimeRange& range) override;
    void set_afk_end(core::EntryId id, core::TimePoint end) override;
    core::EntryId add_watching(const core::TimeRange& range) override;
    void set_watching_end(core::EntryId id, core::TimePoint end) override;

    /// Returns the window entries that overlap the range, oldest first.
    [[nodiscard]] std::vector<core::WindowEntry> windows(const core::TimeRange& range) const;

    /// Returns the AFK stretches that overlap the range, oldest first.
    [[nodiscard]] std::vector<core::TimeRange> afk(const core::TimeRange& range) const;

    /// Returns the stretches of watching a video that overlap the range, oldest first.
    [[nodiscard]] std::vector<core::TimeRange> watching(const core::TimeRange& range) const;

    /// Returns when the oldest entry starts, or nothing if there are no entries.
    [[nodiscard]] std::optional<core::TimePoint> first_entry() const;

    /// Saves entries that were recorded by another program, all or none.
    void add_history(std::span<const core::WindowEntry> windows,
                     std::span<const core::TimeRange> afk);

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

    /// Returns every app that was ever recorded.
    [[nodiscard]] std::vector<std::string> recorded_apps() const;

    /// Returns the categories and their rules, in the order they were made.
    [[nodiscard]] std::vector<core::Category> categories() const;

    /// Makes a category without rules.
    void add_category(std::string_view name);

    /// Changes the name of a category.
    void rename_category(core::CategoryId id, std::string_view name);

    /// Deletes a category and its rules.
    void delete_category(core::CategoryId id);

    /// Adds a rule. If another category has the same rule, it moves to this one.
    void add_rule(core::CategoryId category, core::RuleKind kind, std::string_view value);

    /// Deletes a rule.
    void delete_rule(core::CategoryId id);

    /// Changes the category of some entries.
    /// @return What to send to undo the change.
    std::vector<core::CategoryChoice> choose_categories(
        std::span<const core::CategoryChoice> choices);

    /// Returns the labels that overlap the range, oldest first.
    [[nodiscard]] std::vector<core::AwayLabel> away_labels(const core::TimeRange& range) const;

    /// Labels a time away, and removes the labels that overlap it. An empty text only removes.
    void set_away_label(const core::AwayLabel& label);

    /// Deletes everything recorded in the range, forever. Entries partly inside are cut.
    void delete_range(const core::TimeRange& range);

    /// Writes a copy of everything to a new file.
    void copy_to(const std::filesystem::path& file) const;

    /// Replaces everything with what another database file has. If it fails, nothing changes.
    /// The other file is upgraded if needed.
    void replace_with(const std::filesystem::path& file);

  private:
    struct Closer {
        void operator()(sqlite3* connection) const;
    };

    core::EntryId add_stretch(std::string_view sql, const core::TimeRange& range);
    void set_end(std::string_view sql, core::EntryId id, core::TimePoint end);
    [[nodiscard]] std::vector<core::TimeRange> stretches(std::string_view sql,
                                                         const core::TimeRange& range) const;
    [[nodiscard]] std::vector<std::string> texts(std::string_view sql) const;
    void split_window(core::TimePoint at);
    void delete_inside(std::string_view table, const core::TimeRange& range);
    void upgrade();

    std::unique_ptr<sqlite3, Closer> connection_;
};

}
