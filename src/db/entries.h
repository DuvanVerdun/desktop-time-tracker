#pragma once

#include <optional>
#include <span>
#include <string>
#include <string_view>
#include <vector>

#include "core/entries.h"

struct sqlite3;

namespace db {

/// Everything that was recorded, as it was recorded.
class Entries : public core::EntryStore {
  public:
    /// The connection must outlive this.
    explicit Entries(sqlite3* connection);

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

    /// Returns every app that was ever recorded.
    [[nodiscard]] std::vector<std::string> recorded_apps() const;

  private:
    core::EntryId add_stretch(std::string_view sql, const core::TimeRange& range);
    void set_end(std::string_view sql, core::EntryId id, core::TimePoint end);
    [[nodiscard]] std::vector<core::TimeRange> stretches(std::string_view sql,
                                                         const core::TimeRange& range) const;

    sqlite3* connection_;
};

}
