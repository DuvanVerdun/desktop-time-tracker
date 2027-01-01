#pragma once

#include <filesystem>

#include "db/categories.h"
#include "db/connection.h"
#include "db/edits.h"
#include "db/entries.h"
#include "db/settings.h"

namespace db {

/// The SQLite file with everything that was tracked. Safe to use from several threads.
class Database {
  public:
    /// Opens the file, creating or upgrading it if needed.
    /// @throws DatabaseError if the file cannot be used.
    explicit Database(const std::filesystem::path& file);

    /// Returns what was recorded.
    [[nodiscard]] Entries& entries() { return entries_; }

    /// Returns what was recorded, only to read it.
    [[nodiscard]] const Entries& entries() const { return entries_; }

    /// Returns what the user changed in what was recorded.
    [[nodiscard]] Edits& edits() { return edits_; }

    /// Returns what the user changed in what was recorded, only to read it.
    [[nodiscard]] const Edits& edits() const { return edits_; }

    /// Returns what the user chose about recording.
    [[nodiscard]] Settings& settings() { return settings_; }

    /// Returns what the user chose about recording, only to read it.
    [[nodiscard]] const Settings& settings() const { return settings_; }

    /// Returns the categories.
    [[nodiscard]] Categories& categories() { return categories_; }

    /// Returns the categories, only to read them.
    [[nodiscard]] const Categories& categories() const { return categories_; }

    /// Writes a copy of everything to a new file.
    void copy_to(const std::filesystem::path& file) const;

    /// Replaces everything with what another database file has. If it fails, nothing changes.
    /// The other file is upgraded if needed.
    void replace_with(const std::filesystem::path& file);

  private:
    Connection connection_;
    Entries entries_;
    Edits edits_;
    Settings settings_;
    Categories categories_;
};

}
