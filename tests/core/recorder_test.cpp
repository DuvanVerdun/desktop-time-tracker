#include "core/recorder.h"

#include <gtest/gtest.h>

#include <vector>

namespace core {
namespace {

using std::chrono::minutes;
using std::chrono::seconds;

Window editor() { return {.app = "editor.exe", .title = "notes"}; }
Window browser() { return {.app = "browser.exe", .title = "news"}; }

TimePoint at(int second) { return TimePoint{seconds{second}}; }

TimeRange range(int start, int end) { return {.start = at(start), .end = at(end)}; }

class MemoryStore : public EntryStore {
  public:
    std::vector<WindowEntry> windows;
    std::vector<TimeRange> afk;
    std::vector<TimeRange> watching;

    EntryId add_window(const WindowEntry& entry) override {
        windows.push_back(entry);
        return static_cast<EntryId>(windows.size()) - 1;
    }
    void set_window_end(EntryId id, TimePoint end) override {
        windows.at(static_cast<std::size_t>(id)).range.end = end;
    }
    EntryId add_afk(const TimeRange& stretch) override {
        afk.push_back(stretch);
        return static_cast<EntryId>(afk.size()) - 1;
    }
    void set_afk_end(EntryId id, TimePoint end) override {
        afk.at(static_cast<std::size_t>(id)).end = end;
    }
    EntryId add_watching(const TimeRange& stretch) override {
        watching.push_back(stretch);
        return static_cast<EntryId>(watching.size()) - 1;
    }
    void set_watching_end(EntryId id, TimePoint end) override {
        watching.at(static_cast<std::size_t>(id)).end = end;
    }
};

class RecorderTest : public testing::Test {
  protected:
    void use(const Window& window, int from, int to, seconds idle = seconds{0}) {
        for (int second = from; second <= to; ++second) {
            recorder.record(
                {.at = at(second), .window = window, .idle = idle + seconds{second - from}});
        }
    }

    void watch(int from, int to, int last_input) {
        for (int second = from; second <= to; ++second) {
            recorder.record({.at = at(second),
                             .window = browser(),
                             .idle = seconds{second - last_input},
                             .video = true});
        }
    }

    MemoryStore store;
    Controls controls{{"secret.exe"}};
    Recorder recorder{store, controls};
};

TEST_F(RecorderTest, JoinsEqualSamplesAndSplitsWhenTheWindowChanges) {
    use(editor(), 0, 9);
    use(browser(), 10, 15);
    recorder.finish();

    EXPECT_EQ(store.windows, (std::vector<WindowEntry>{
                                 {.range = range(0, 10), .window = editor()},
                                 {.range = range(10, 15), .window = browser()},
                             }));
    EXPECT_TRUE(store.afk.empty());
}

TEST_F(RecorderTest, SavesAGrowingEntryRegularly) {
    use(editor(), 0, 25);

    EXPECT_EQ(store.windows.at(0).range, range(0, 20));
}

TEST_F(RecorderTest, NeverCountsGapsBetweenSamples) {
    use(editor(), 0, 10);
    use(editor(), 100, 110);
    recorder.finish();

    ASSERT_EQ(store.windows.size(), 2);
    EXPECT_EQ(store.windows.at(0).range, range(0, 10));
    EXPECT_EQ(store.windows.at(1).range, range(100, 110));
}

TEST_F(RecorderTest, StartsAgainWhenTheClockGoesBack) {
    use(editor(), 100, 110);
    use(editor(), 50, 60);
    recorder.finish();

    ASSERT_EQ(store.windows.size(), 2);
    EXPECT_EQ(store.windows.at(0).range, range(100, 110));
    EXPECT_EQ(store.windows.at(1).range, range(50, 60));
}

TEST_F(RecorderTest, SavesNothingWhilePaused) {
    use(editor(), 0, 10);
    controls.set_paused(true);
    use(editor(), 11, 13);
    controls.set_paused(false);
    use(editor(), 14, 20);
    recorder.finish();

    ASSERT_EQ(store.windows.size(), 2);
    EXPECT_EQ(store.windows.at(0).range, range(0, 10));
    EXPECT_EQ(store.windows.at(1).range, range(14, 20));
}

TEST_F(RecorderTest, NeverSavesExcludedApps) {
    use(editor(), 0, 10);
    use({.app = "secret.exe", .title = "private"}, 11, 300);
    use(browser(), 301, 310);
    recorder.finish();

    EXPECT_EQ(store.windows, (std::vector<WindowEntry>{
                                 {.range = range(0, 10), .window = editor()},
                                 {.range = range(301, 310), .window = browser()},
                             }));
    EXPECT_TRUE(store.afk.empty());
}

TEST_F(RecorderTest, CountsAfkFromTheLastInput) {
    use(editor(), 0, 20);
    use(editor(), 21, 300);
    use(editor(), 301, 310);
    recorder.finish();

    ASSERT_EQ(store.afk.size(), 1);
    EXPECT_EQ(store.afk.at(0), range(21, 300));
    EXPECT_EQ(store.windows.at(0).range, range(0, 310));
}

TEST_F(RecorderTest, NeverCountsAfkFromBeforeTrackingStarted) {
    use(editor(), 100, 110, minutes{10});
    recorder.finish();

    ASSERT_EQ(store.afk.size(), 1);
    EXPECT_EQ(store.afk.at(0), range(100, 110));
}

TEST_F(RecorderTest, IsAfkAsSoonAsTheScreenLocks) {
    use(editor(), 0, 10);
    for (int second = 11; second <= 20; ++second) {
        recorder.record({.at = at(second), .window = browser(), .locked = true});
    }
    recorder.finish();

    EXPECT_EQ(store.windows,
              (std::vector<WindowEntry>{{.range = range(0, 10), .window = editor()}}));
    ASSERT_EQ(store.afk.size(), 1);
    EXPECT_EQ(store.afk.at(0), range(11, 20));
}

TEST_F(RecorderTest, CountsAVideoWithoutInputAsWatching) {
    watch(0, 1000, 0);
    recorder.finish();

    EXPECT_EQ(store.watching, std::vector{range(0, 1000)});
    EXPECT_TRUE(store.afk.empty());
}

TEST_F(RecorderTest, IsNotWatchingWhileTheUserIsActive) {
    for (int second = 0; second <= 1000; ++second) {
        recorder.record({.at = at(second), .window = browser(), .video = true});
    }
    recorder.finish();

    EXPECT_TRUE(store.watching.empty());
    EXPECT_TRUE(store.afk.empty());
}

TEST_F(RecorderTest, StartsWatchingWithTheVideo) {
    use(browser(), 0, 100);
    watch(101, 400, 0);
    recorder.finish();

    EXPECT_EQ(store.watching, std::vector{range(101, 400)});
}

TEST_F(RecorderTest, CountsAfkFromTheEndOfTheVideo) {
    watch(0, 1000, 0);
    use(browser(), 1001, 1300, seconds{1001});
    recorder.finish();

    EXPECT_EQ(store.watching, std::vector{range(0, 1000)});
    EXPECT_EQ(store.afk, std::vector{range(1000, 1300)});
}

TEST_F(RecorderTest, StaysAfkWhenAVideoStartsByItself) {
    use(browser(), 0, 300);
    watch(301, 600, 0);
    recorder.finish();

    EXPECT_TRUE(store.watching.empty());
    EXPECT_EQ(store.afk, std::vector{range(0, 600)});
}

TEST_F(RecorderTest, StopsWatchingWhenTheScreenLocks) {
    watch(0, 500, 0);
    recorder.record(
        {.at = at(501), .window = browser(), .idle = seconds{501}, .locked = true, .video = true});
    recorder.finish();

    EXPECT_EQ(store.watching, std::vector{range(0, 500)});
    EXPECT_EQ(store.afk, std::vector{range(500, 501)});
}

TEST_F(RecorderTest, CountsVideosAsAfkWhenTurnedOff) {
    controls.set_counts_videos(false);
    watch(0, 1000, 0);
    recorder.finish();

    EXPECT_TRUE(store.watching.empty());
    EXPECT_EQ(store.afk, std::vector{range(0, 1000)});
}

TEST_F(RecorderTest, EndsTheEntryWhenThereIsNoWindow) {
    use(editor(), 0, 10);
    recorder.record({.at = at(11), .window = std::nullopt});
    use(editor(), 12, 20);
    recorder.finish();

    ASSERT_EQ(store.windows.size(), 2);
    EXPECT_EQ(store.windows.at(0).range, range(0, 10));
}

TEST_F(RecorderTest, DoesNotRecordHiddenWindows) {
    use(editor(), 0, 10);
    recorder.record({.at = at(11), .window = std::nullopt, .hidden = true});
    use(editor(), 12, 20);
    recorder.finish();

    ASSERT_EQ(store.windows.size(), 2);
    EXPECT_EQ(store.windows.at(1).range, range(12, 20));
    EXPECT_TRUE(store.afk.empty());
}

TEST_F(RecorderTest, StartsNewEntriesAfterHistoryChanges) {
    use(editor(), 0, 10);
    recorder.change_history([this] {
        EXPECT_EQ(store.windows.at(0).range, range(0, 10));
        store.windows.at(0).range = range(0, 4);
    });
    use(editor(), 11, 20);
    recorder.finish();

    ASSERT_EQ(store.windows.size(), 2);
    EXPECT_EQ(store.windows.at(0).range, range(0, 4));
    EXPECT_EQ(store.windows.at(1).range, range(11, 20));
}

}
}
