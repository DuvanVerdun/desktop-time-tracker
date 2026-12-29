#include "core/app_name.h"

#include <algorithm>
#include <array>

#include "core/text.h"

namespace core {
namespace {

struct KnownApp {
    std::string_view program;
    std::string_view name;
};

constexpr std::array kKnownApps{
    KnownApp{.program = "applicationframehost", .name = "Windows app"},
    KnownApp{.program = "calculatorapp", .name = "Calculator"},
    KnownApp{.program = "code", .name = "VS Code"},
    KnownApp{.program = "devenv", .name = "Visual Studio"},
    KnownApp{.program = "excel", .name = "Excel"},
    KnownApp{.program = "explorer", .name = "File Explorer"},
    KnownApp{.program = "ms-teams", .name = "Teams"},
    KnownApp{.program = "msedge", .name = "Edge"},
    KnownApp{.program = "mspaint", .name = "Paint"},
    KnownApp{.program = "olk", .name = "Outlook"},
    KnownApp{.program = "powerpnt", .name = "PowerPoint"},
    KnownApp{.program = "steamwebhelper", .name = "Steam"},
    KnownApp{.program = "systemsettings", .name = "Settings"},
    KnownApp{.program = "taskmgr", .name = "Task Manager"},
    KnownApp{.program = "whatsapp.root", .name = "WhatsApp"},
    KnownApp{.program = "windowsterminal", .name = "Terminal"},
    KnownApp{.program = "winword", .name = "Word"},
};

constexpr std::string_view kExtension = ".exe";

}

std::string app_name(std::string_view program) {
    std::string folded = fold_case(program);
    if (folded.ends_with(kExtension)) {
        folded.resize(folded.size() - kExtension.size());
    }
    const auto known = std::ranges::find(kKnownApps, folded, &KnownApp::program);
    if (known != kKnownApps.end()) {
        return std::string(known->name);
    }
    std::string name(program.substr(0, folded.size()));
    if (!name.empty() && name.front() >= 'a' && name.front() <= 'z') {
        name.front() = static_cast<char>(name.front() - 'a' + 'A');
    }
    return name;
}

}
