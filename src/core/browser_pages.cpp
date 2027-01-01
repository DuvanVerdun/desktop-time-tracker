#include "core/browser_pages.h"

#include <algorithm>
#include <utility>

#include "core/text.h"
#include "core/website.h"

namespace core {
namespace {

constexpr const char* kBrowser = "chrome.exe";

bool is_recent(TimePoint report, TimePoint now) {
    return now - report <= BrowserPages::kForgetAfter;
}

}

void BrowserPages::report(const std::string& profile, std::optional<Page> page, TimePoint at) {
    const std::scoped_lock lock(mutex_);
    std::erase_if(reports_, [&](const auto& report) { return !is_recent(report.second.at, at); });
    reports_.insert_or_assign(profile, Report{.page = std::move(page), .at = at});
}

bool BrowserPages::connected(TimePoint now) const {
    const std::scoped_lock lock(mutex_);
    return has_recent(now);
}

bool BrowserPages::has_recent(TimePoint now) const {
    return std::ranges::any_of(
        reports_, [&](const auto& report) { return is_recent(report.second.at, now); });
}

void BrowserPages::complete(Sample& sample) const {
    if (!sample.window || fold_case(sample.window->app) != kBrowser) {
        return;
    }
    const std::scoped_lock lock(mutex_);
    if (!has_recent(sample.at)) {
        return;
    }
    std::optional<Report> newest;
    for (const auto& [profile, report] : reports_) {
        const bool in_front = report.page && is_recent(report.at, sample.at);
        if (in_front && (!newest || report.at > newest->at)) {
            newest = report;
        }
    }
    if (!newest || !newest->page) {
        sample.window.reset();
        sample.hidden = true;
        return;
    }
    sample.window->title = newest->page->title;
    sample.window->address = clean_address(newest->page->address);
}

}
