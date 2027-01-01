#include "db/backups.h"

#include <algorithm>
#include <chrono>
#include <exception>
#include <format>
#include <sstream>
#include <system_error>
#include <utility>

namespace db {
namespace {

constexpr std::string_view kExtension = ".db";
constexpr const char* kUnfinished = "unfinished.tmp";

bool is_date(const std::string& name) {
    std::istringstream stream(name);
    std::chrono::year_month_day date{};
    stream >> std::chrono::parse("%F", date);
    return !stream.fail() && std::format("{:%F}", date) == name;
}

/// A file that is deleted at the end, unless it was moved to another place.
class TemporaryFile {
  public:
    explicit TemporaryFile(std::filesystem::path file) : path_(std::move(file)) {
        std::filesystem::remove(path_);
    }
    ~TemporaryFile() {
        std::error_code ignored;
        std::filesystem::remove(path_, ignored);
    }
    TemporaryFile(const TemporaryFile&) = delete;
    TemporaryFile& operator=(const TemporaryFile&) = delete;
    TemporaryFile(TemporaryFile&&) = delete;
    TemporaryFile& operator=(TemporaryFile&&) = delete;

    [[nodiscard]] const std::filesystem::path& path() const { return path_; }

  private:
    std::filesystem::path path_;
};

std::string local_date(core::TimePoint time) {
    const auto local = std::chrono::current_zone()->to_local(time);
    return std::format("{:%F}", std::chrono::floor<std::chrono::days>(local));
}

}

Backups::Backups(Database& database, std::filesystem::path folder)
    : database_(&database), folder_(std::move(folder)) {}

std::filesystem::path Backups::file_of(std::string_view name) const {
    std::filesystem::path file = folder_ / name;
    file += kExtension;
    return file;
}

std::vector<std::string> Backups::daily_names() const {
    std::vector<std::string> names;
    if (!std::filesystem::exists(folder_)) {
        return names;
    }
    for (const auto& entry : std::filesystem::directory_iterator(folder_)) {
        if (entry.path().extension() != kExtension) {
            continue;
        }
        const std::u8string stem = entry.path().stem().u8string();
        std::string name(stem.begin(), stem.end());
        if (is_date(name)) {
            names.push_back(std::move(name));
        }
    }
    std::ranges::sort(names, std::ranges::greater{});
    return names;
}

std::vector<std::string> Backups::all_names() const {
    std::vector<std::string> names = daily_names();
    if (std::filesystem::exists(file_of(kBeforeRestore))) {
        names.emplace_back(kBeforeRestore);
    }
    return names;
}

void Backups::save_daily(core::TimePoint now) {
    const std::scoped_lock lock(mutex_);
    try {
        std::filesystem::create_directories(folder_);
        const std::filesystem::path today = file_of(local_date(now));
        if (!std::filesystem::exists(today)) {
            const TemporaryFile copy(folder_ / kUnfinished);
            database_->copy_to(copy.path());
            std::filesystem::rename(copy.path(), today);
        }
        const std::vector<std::string> names = daily_names();
        for (std::size_t old = kKept; old < names.size(); ++old) {
            std::filesystem::remove(file_of(names.at(old)));
        }
        problem_.clear();
    } catch (const std::exception& error) {
        problem_ = error.what();
    }
}

std::string Backups::problem() const {
    const std::scoped_lock lock(mutex_);
    return problem_;
}

std::vector<std::string> Backups::names() const {
    const std::scoped_lock lock(mutex_);
    return all_names();
}

bool Backups::restore(std::string_view name) {
    const std::scoped_lock lock(mutex_);
    const std::vector<std::string> known = all_names();
    if (std::ranges::find(known, name) == known.end()) {
        return false;
    }
    const TemporaryFile current(folder_ / kUnfinished);
    database_->copy_to(current.path());
    database_->replace_with(file_of(name));
    std::filesystem::rename(current.path(), file_of(kBeforeRestore));
    return true;
}

void Backups::delete_range(const core::TimeRange& range) {
    const std::scoped_lock lock(mutex_);
    std::filesystem::remove(folder_ / kUnfinished);
    std::exception_ptr problem;
    for (const std::string& name : all_names()) {
        try {
            Database(file_of(name)).delete_range(range);
        } catch (const DatabaseError&) {
            problem = std::current_exception();
        }
    }
    if (problem) {
        std::rethrow_exception(problem);
    }
}

}
