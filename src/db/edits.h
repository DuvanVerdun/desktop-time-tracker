#pragma once

#include <span>
#include <string_view>
#include <vector>

#include "core/entries.h"

struct sqlite3;

namespace db {

/// What the user changed in what was recorded.
class Edits {
  public:
    /// The connection must outlive this.
    explicit Edits(sqlite3* connection);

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

  private:
    void split_window(core::TimePoint at);
    void delete_inside(std::string_view table, const core::TimeRange& range);

    sqlite3* connection_;
};

}
