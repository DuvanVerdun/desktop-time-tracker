#include "core/recorder.h"

#include <algorithm>

namespace core {

Recorder::Recorder(EntryStore& store, const Controls& controls)
    : store_(&store), controls_(&controls) {}

bool Recorder::may_track(const Sample& sample) const {
    const bool excluded = sample.window && controls_->excludes(sample.window->app);
    return !controls_->paused() && !excluded;
}

void Recorder::record(const Sample& sample) {
    const bool has_gap =
        tracking_since_ && (sample.at < last_sample_ || sample.at - last_sample_ > kLongestGap);
    if (has_gap || !may_track(sample)) {
        finish();
    }
    if (!may_track(sample)) {
        return;
    }
    if (!tracking_since_) {
        tracking_since_ = sample.at;
    }
    last_sample_ = sample.at;
    record_window(sample);
    record_afk(sample);
}

void Recorder::record_window(const Sample& sample) {
    if (!sample.window || sample.locked) {
        close_window();
        return;
    }
    if (window_entry_) {
        window_entry_->end = sample.at;
        if (window_ != *sample.window) {
            close_window();
        } else if (sample.at - window_entry_->saved_end >= kSaveEvery) {
            store_->set_window_end(window_entry_->id, sample.at);
            window_entry_->saved_end = sample.at;
        }
    }
    if (!window_entry_) {
        window_ = *sample.window;
        const TimeRange range{.start = sample.at, .end = sample.at};
        const EntryId id = store_->add_window({.range = range, .window = window_});
        window_entry_ = Open{.id = id, .end = sample.at, .saved_end = sample.at};
    }
}

void Recorder::record_afk(const Sample& sample) {
    if (!sample.locked && sample.idle < kAfkAfter) {
        close_afk();
        return;
    }
    if (!afk_entry_) {
        const TimePoint start = std::max(*tracking_since_, sample.at - sample.idle);
        const TimeRange range{.start = start, .end = sample.at};
        const EntryId id = store_->add_afk(range);
        afk_entry_ = Open{.id = id, .end = sample.at, .saved_end = sample.at};
        return;
    }
    afk_entry_->end = sample.at;
    if (sample.at - afk_entry_->saved_end >= kSaveEvery) {
        store_->set_afk_end(afk_entry_->id, sample.at);
        afk_entry_->saved_end = sample.at;
    }
}

void Recorder::close_window() {
    if (window_entry_ && window_entry_->end != window_entry_->saved_end) {
        store_->set_window_end(window_entry_->id, window_entry_->end);
    }
    window_entry_.reset();
}

void Recorder::close_afk() {
    if (afk_entry_ && afk_entry_->end != afk_entry_->saved_end) {
        store_->set_afk_end(afk_entry_->id, afk_entry_->end);
    }
    afk_entry_.reset();
}

void Recorder::finish() {
    close_window();
    close_afk();
    tracking_since_.reset();
}

}
