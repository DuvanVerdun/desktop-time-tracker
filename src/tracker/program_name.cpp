#include "tracker/program_name.h"

#include <filesystem>
#include <memory>

namespace tracker {
namespace {

constexpr DWORD kLongestPath = 32'768;

struct HandleCloser {
    void operator()(HANDLE handle) const { CloseHandle(handle); }
};
using Handle = std::unique_ptr<void, HandleCloser>;

}

std::wstring program_name(DWORD process_id) {
    const Handle process(OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, FALSE, process_id));
    if (!process) {
        return {};
    }
    std::wstring path(kLongestPath, L'\0');
    DWORD size = kLongestPath;
    if (QueryFullProcessImageNameW(process.get(), 0, path.data(), &size) == FALSE) {
        return {};
    }
    path.resize(size);
    return std::filesystem::path(path).filename().wstring();
}

}
