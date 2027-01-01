#pragma once

#include <filesystem>
#include <mutex>
#include <string>
#include <string_view>
#include <vector>

#include "db/database.h"

namespace db {

/// Copies of the database, one per day, in a folder on this PC. Safe to use from several threads.
class Backups {
  public:
    /// How many daily copies are kept.
    static constexpr std::size_t kKept = 7;

    /// The name of the copy that is made before restoring another one.
    static constexpr std::string_view kBeforeRestore = "before-restore";

    /// The database must outlive the backups.
    Backups(Database& database, std::filesystem::path folder);

    /// Makes the copy of the day if it is missing, and deletes the oldest ones. If it fails,
    /// `problem` tells why.
    void save_daily(core::TimePoint now);

    /// Returns why the last daily copy failed, or an empty text if it worked.
    [[nodiscard]] std::string problem() const;

    /// Returns the names of the daily copies, such as `2026-01-31`, newest first. If there is a
    /// copy from before a restore, it is the last one.
    [[nodiscard]] std::vector<std::string> names() const;

    /// Replaces the database with a copy, after saving what it has now.
    /// @return False if there is no copy with that name.
    bool restore(std::string_view name);

    /// Deletes everything recorded in the range from every copy.
    /// @throws DatabaseError if a copy is damaged, after changing all the others.
    void delete_range(const core::TimeRange& range);

  private:
    [[nodiscard]] std::filesystem::path file_of(std::string_view name) const;
    [[nodiscard]] std::vector<std::string> daily_names() const;
    [[nodiscard]] std::vector<std::string> all_names() const;

    mutable std::mutex mutex_;
    Database* database_;
    std::filesystem::path folder_;
    std::string problem_;
};

}
