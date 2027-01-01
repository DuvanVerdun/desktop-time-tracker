#include "core/clock.h"

namespace core {

TimePoint current_time() {
    return std::chrono::floor<std::chrono::milliseconds>(std::chrono::system_clock::now());
}

}
