#include "core/search.h"

#include <algorithm>
#include <iterator>
#include <map>
#include <sstream>
#include <tuple>

#include "core/app_name.h"
#include "core/text.h"

namespace core {
namespace {

std::vector<std::string> split_words(std::string_view query) {
    std::istringstream stream(fold_case(query));
    std::vector<std::string> words;
    std::string word;
    while (stream >> word) {
        words.push_back(word);
    }
    return words;
}

bool contains_all(const std::string& text, const std::vector<std::string>& words) {
    const std::string folded = fold_case(text);
    return std::ranges::all_of(
        words, [&](const std::string& word) { return folded.find(word) != std::string::npos; });
}

}

std::chrono::milliseconds total_since(TimePoint since, std::span<const TimeRange> stretches) {
    std::chrono::milliseconds total{0};
    for (const TimeRange& stretch : stretches) {
        if (stretch.end > since) {
            total += stretch.end - std::max(stretch.start, since);
        }
    }
    return total;
}

Found search(std::string_view query, std::span<const WindowEntry> windows,
             std::span<const TimeRange> afk, std::span<const AwayLabel> labels,
             const Categorizer& categorizer) {
    const std::vector<std::string> words = split_words(query);
    if (words.empty()) {
        return {};
    }
    std::vector<WindowEntry> matches;
    std::ranges::copy_if(windows, std::back_inserter(matches), [&](const WindowEntry& entry) {
        const Window& window = entry.window;
        return contains_all(app_name(window.app) + ' ' + window.title + ' ' + window.address,
                            words);
    });

    Found found;
    std::map<std::tuple<std::string, std::string, std::string>, SearchResult> groups;
    std::vector<Block> blocks = build_timeline(kAllTime, matches, afk, {});
    categorizer.categorize(blocks);
    for (const Block& block : blocks) {
        if (!block.window) {
            continue;
        }
        const Window& window = *block.window;
        SearchResult& group = groups[{window.app, window.title, window.address}];
        group.window = window;
        group.category = block.category;
        group.total += length_of(block.range);
        group.last = block.range;
        found.stretches.push_back(block.range);
    }

    found.results.reserve(groups.size());
    for (const auto& [key, group] : groups) {
        found.results.push_back(group);
    }
    for (const AwayLabel& label : labels) {
        if (contains_all(label.text, words)) {
            found.stretches.push_back(label.range);
            found.results.push_back({.window = std::nullopt,
                                     .label = label.text,
                                     .total = length_of(label.range),
                                     .last = label.range});
        }
    }
    std::ranges::sort(found.results, std::ranges::greater{},
                      [](const SearchResult& result) { return result.last.start; });
    return found;
}

}
