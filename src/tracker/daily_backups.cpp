#include "tracker/daily_backups.h"

#include <chrono>
#include <condition_variable>
#include <mutex>
#include <stop_token>

#include "core/clock.h"

namespace tracker {
namespace {

constexpr std::chrono::minutes kCheckEvery{1};

}

std::jthread start_daily_backups(db::Backups& backups) {
    return std::jthread([&backups](const std::stop_token& stop) {
        std::mutex mutex;
        std::condition_variable_any wake;
        std::unique_lock lock(mutex);
        while (!stop.stop_requested()) {
            backups.save_daily(core::current_time());
            wake.wait_for(lock, stop, kCheckEvery, [] { return false; });
        }
    });
}

}
