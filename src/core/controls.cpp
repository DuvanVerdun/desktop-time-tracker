#include "core/controls.h"

#include <algorithm>
#include <utility>

namespace core {

Controls::Controls(const std::vector<std::string>& excluded_apps, bool counts_videos,
                   std::vector<std::string> title_filters) {
    load(excluded_apps, counts_videos, std::move(title_filters));
}

void Controls::load(const std::vector<std::string>& excluded_apps, bool counts_videos,
                    std::vector<std::string> title_filters) {
    set_counts_videos(counts_videos);
    set_title_filters(std::move(title_filters));
    const std::scoped_lock lock(mutex_);
    excluded_apps_ = {excluded_apps.begin(), excluded_apps.end()};
}

bool Controls::paused() const { return paused_; }

void Controls::set_paused(bool paused) { paused_ = paused; }

bool Controls::counts_videos() const { return counts_videos_; }

void Controls::set_counts_videos(bool counts) { counts_videos_ = counts; }

bool Controls::hides(const Window& window) const {
    const std::string title = fold_case(window.title);
    const std::string address = fold_case(window.address);
    const std::scoped_lock lock(mutex_);
    return excluded_apps_.contains(window.app) ||
           std::ranges::any_of(title_filters_, [&](const std::string& word) {
               const std::string folded = fold_case(word);
               return title.find(folded) != std::string::npos ||
                      address.find(folded) != std::string::npos;
           });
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

std::vector<std::string> Controls::title_filters() const {
    const std::scoped_lock lock(mutex_);
    return title_filters_;
}

void Controls::set_title_filters(std::vector<std::string> words) {
    std::ranges::sort(words, LessIgnoringCase{});
    const std::scoped_lock lock(mutex_);
    title_filters_ = std::move(words);
}

}
