#pragma once

#include <cstdint>
#include <string>

#include "core/time_range.h"

namespace core {

/// The app and title of a window.
struct Window {
    std::string app;
    std::string title;

    /// The web page, without private parts. Empty in windows that are not a website.
    std::string address;

    bool operator==(const Window&) const = default;
};

/// A stretch of time spent in one window.
struct WindowEntry {
    TimeRange range;
    Window window;

    bool operator==(const WindowEntry&) const = default;
};

/// Identifies a saved entry.
using EntryId = std::int64_t;

/// A place where entries are saved.
class EntryStore {
  public:
    EntryStore() = default;
    EntryStore(const EntryStore&) = delete;
    EntryStore& operator=(const EntryStore&) = delete;
    EntryStore(EntryStore&&) = delete;
    EntryStore& operator=(EntryStore&&) = delete;
    virtual ~EntryStore() = default;

    /// Saves a new window entry.
    virtual EntryId add_window(const WindowEntry& entry) = 0;

    /// Moves the end of a saved window entry.
    virtual void set_window_end(EntryId id, TimePoint end) = 0;

    /// Saves a new stretch of time away from the keyboard.
    virtual EntryId add_afk(const TimeRange& range) = 0;

    /// Moves the end of a saved AFK stretch.
    virtual void set_afk_end(EntryId id, TimePoint end) = 0;

    /// Saves a new stretch of time watching a video.
    virtual EntryId add_watching(const TimeRange& range) = 0;

    /// Moves the end of a saved watching stretch.
    virtual void set_watching_end(EntryId id, TimePoint end) = 0;
};

}
