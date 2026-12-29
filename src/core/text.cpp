#include "core/text.h"

namespace core {
namespace {

constexpr unsigned char kAccentedPrefix = 0xC3;
constexpr unsigned char kFirstAccented = 0x80;
constexpr unsigned char kLastAccented = 0x9E;
constexpr unsigned char kTimesSign = 0x97;
constexpr unsigned char kToLower = 0x20;

bool is_upper(unsigned char letter, unsigned char previous) {
    if (previous == kAccentedPrefix) {
        return letter >= kFirstAccented && letter <= kLastAccented && letter != kTimesSign;
    }
    return letter >= 'A' && letter <= 'Z';
}

}

std::string fold_case(std::string_view text) {
    std::string folded(text);
    unsigned char previous = 0;
    for (char& letter : folded) {
        const auto byte = static_cast<unsigned char>(letter);
        if (is_upper(byte, previous)) {
            letter = static_cast<char>(byte + kToLower);
        }
        previous = byte;
    }
    return folded;
}

bool LessIgnoringCase::operator()(std::string_view a, std::string_view b) const {
    return fold_case(a) < fold_case(b);
}

}
