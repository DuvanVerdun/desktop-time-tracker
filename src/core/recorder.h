#pragma once

#include <chrono>
#include <functional>
#include <mutex>
#include <optional>

#include "core/controls.h"
#include "core/entries.h"

namespace core {

/// What the computer looked like at one moment.
struct Sample {
    TimePoint at;
    std::optional<Window> window;
    std::chrono::milliseconds idle{0};
    bool locked = false;

    /// The active app is playing a video.
    bool video = false;

    /// The active window must not be recorded.
    bool hidden = false;
};

/// Turns samples into saved window, AFK and watching entries. Safe to use from several threads.
class Recorder {
  public:
    /// Time without input or video before the user counts as AFK.
    static constexpr std::chrono::minutes kAfkAfter{3};

    /// Longest time between samples that still counts as tracked.
    static constexpr std::chrono::seconds kLongestGap{5};

    /// How often the end of a growing entry is saved.
    static constexpr std::chrono::seconds kSaveEvery{10};

    /// The store and controls must outlive the recorder.
    Recorder(EntryStore& store, const Controls& controls);

    /// Adds the next sample.
    void record(const Sample& sample);

    /// Saves and closes the current entries. Call it before the program ends.
    void finish();

    /// Changes what was already saved while nothing is being recorded. The current entries are
    /// closed first, so they can't undo the change by growing.
    void change_history(const std::function<void()>& change);

  private:
    struct Open {
        EntryId id;
        TimePoint end;
        TimePoint saved_end;
    };
    using SetEnd = void (EntryStore::*)(EntryId, TimePoint);

    void close_all();
    [[nodiscard]] bool may_track(const Sample& sample) const;
    void record_window(const Sample& sample);
    void record_watching(const Sample& sample);
    void record_afk(const Sample& sample);
    void grow(Open& entry, TimePoint end, SetEnd set_end);
    void close(std::optional<Open>& entry, SetEnd set_end);

    std::mutex mutex_;
    EntryStore* store_;
    const Controls* controls_;
    std::optional<TimePoint> tracking_since_;
    TimePoint last_sample_;
    std::optional<Open> window_entry_;
    Window window_;
    std::optional<Open> afk_entry_;
    std::optional<Open> watching_entry_;
    std::optional<TimePoint> video_since_;
    std::optional<TimePoint> last_video_;
};

}
