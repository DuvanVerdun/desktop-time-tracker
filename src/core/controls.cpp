#include "core/controls.h"

#include <algorithm>

namespace core {
namespace {

char to_lower(char letter) {
    return letter >= 'A' && letter <= 'Z' ? static_cast<char>(letter - 'A' + 'a') : letter;
}

}

bool Controls::IgnoreCase::operator()(std::string_view a, std::string_view b) const {
    return std::ranges::lexicographical_compare(a, b, {}, to_lower, to_lower);
}

Controls::Controls(const std::vector<std::string>& excluded_apps, bool counts_videos)
    : counts_videos_(counts_videos), excluded_apps_(excluded_apps.begin(), excluded_apps.end()) {}

bool Controls::paused() const { return paused_; }

void Controls::set_paused(bool paused) { paused_ = paused; }

bool Controls::counts_videos() const { return counts_videos_; }

void Controls::set_counts_videos(bool counts) { counts_videos_ = counts; }

bool Controls::excludes(std::string_view app) const {
    const std::scoped_lock lock(mutex_);
    return excluded_apps_.contains(app);
}

std::vector<std::string> Controls::excluded_apps() const {
    const std::scoped_lock lock(mutex_);
    return {excluded_apps_.begin(), excluded_apps_.end()};
}

void Controls::exclude_app(std::string_view app) {
    const std::scoped_lock lock(mutex_);
    excluded_apps_.emplace(app);
}

void Controls::include_app(std::string_view app) {
    const std::scoped_lock lock(mutex_);
    if (const auto found = excluded_apps_.find(app); found != excluded_apps_.end()) {
        excluded_apps_.erase(found);
    }
}

}
