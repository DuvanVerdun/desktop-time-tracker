#pragma once

#include <thread>

#include "db/backups.h"

namespace tracker {

/// Makes the backup of each day in the background, even if the program stays open for days. It
/// ends when the returned thread is destroyed. The backups must outlive it.
std::jthread start_daily_backups(db::Backups& backups);

}
