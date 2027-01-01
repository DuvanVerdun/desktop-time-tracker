#include "core/recorder.h"

#include <algorithm>

namespace core {

Recorder::Recorder(EntryStore& store, const Controls& controls)
    : store_(&store), controls_(&controls) {}

bool Recorder::may_track(const Sample& sample) const {
    const bool hidden = sample.hidden || (sample.window && controls_->hides(*sample.window));
    return !controls_->paused() && !hidden;
}

void Recorder::record(const Sample& sample) {
    const std::scoped_lock lock(mutex_);
    const bool has_gap =
        tracking_since_ && (sample.at < last_sample_ || sample.at - last_sample_ > kLongestGap);
    const bool tracks = may_track(sample);
    if (has_gap || !tracks) {
        close_all();
    }
    if (!tracks) {
        return;
    }
    if (!tracking_since_) {
        tracking_since_ = sample.at;
    }
    last_sample_ = sample.at;
    record_window(sample);
    record_watching(sample);
    record_afk(sample);
}

void Recorder::record_window(const Sample& sample) {
    if (!sample.window || sample.locked) {
        close(window_entry_, &EntryStore::set_window_end);
        return;
    }
    if (window_entry_ && window_ != *sample.window) {
        window_entry_->end = sample.at;
        close(window_entry_, &EntryStore::set_window_end);
    }
    if (window_entry_) {
        grow(*window_entry_, sample.at, &EntryStore::set_window_end);
        return;
    }
    window_ = *sample.window;
    const TimeRange range{.start = sample.at, .end = sample.at};
    const EntryId id = store_->add_window({.range = range, .window = window_});
    window_entry_ = Open{.id = id, .end = sample.at, .saved_end = sample.at};
}

void Recorder::record_watching(const Sample& sample) {
    const bool counts = sample.video && !sample.locked && !afk_entry_ && controls_->counts_videos();
    if (!counts) {
        video_since_.reset();
    } else {
        video_since_ = video_since_.value_or(sample.at);
        last_video_ = sample.at;
    }
    if (!counts || sample.idle < kAfkAfter) {
        close(watching_entry_, &EntryStore::set_watching_end);
        return;
    }
    if (watching_entry_) {
        grow(*watching_entry_, sample.at, &EntryStore::set_watching_end);
        return;
    }
    const TimePoint start = std::max(*video_since_, sample.at - sample.idle);
    const EntryId id = store_->add_watching({.start = start, .end = sample.at});
    watching_entry_ = Open{.id = id, .end = sample.at, .saved_end = sample.at};
}

void Recorder::record_afk(const Sample& sample) {
    const TimePoint last_input = sample.at - sample.idle;
    const TimePoint last_active = std::max(last_input, last_video_.value_or(last_input));
    if (!sample.locked && sample.at - last_active < kAfkAfter) {
        close(afk_entry_, &EntryStore::set_afk_end);
        return;
    }
    if (afk_entry_) {
        grow(*afk_entry_, sample.at, &EntryStore::set_afk_end);
        return;
    }
    const TimePoint start = std::max(*tracking_since_, last_active);
    const EntryId id = store_->add_afk({.start = start, .end = sample.at});
    afk_entry_ = Open{.id = id, .end = sample.at, .saved_end = sample.at};
}

void Recorder::grow(Open& entry, TimePoint end, SetEnd set_end) {
    entry.end = end;
    if (end - entry.saved_end >= kSaveEvery) {
        (store_->*set_end)(entry.id, end);
        entry.saved_end = end;
    }
}

void Recorder::close(std::optional<Open>& entry, SetEnd set_end) {
    if (entry && entry->end != entry->saved_end) {
        (store_->*set_end)(entry->id, entry->end);
    }
    entry.reset();
}

void Recorder::finish() {
    const std::scoped_lock lock(mutex_);
    close_all();
}

void Recorder::change_history(const std::function<void()>& change) {
    const std::scoped_lock lock(mutex_);
    close_all();
    change();
}

void Recorder::close_all() {
    close(window_entry_, &EntryStore::set_window_end);
    close(afk_entry_, &EntryStore::set_afk_end);
    close(watching_entry_, &EntryStore::set_watching_end);
    video_since_.reset();
    last_video_.reset();
    tracking_since_.reset();
}

}
