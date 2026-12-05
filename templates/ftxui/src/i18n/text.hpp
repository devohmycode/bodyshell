// One text of a catalogue (see i18n.hpp).
#pragma once

#include <string_view>

namespace app::i18n {

/// A text of the interface in one language: the key the code names it by, and what it says. A text with values
/// holds each one as `{name}`, the same names in every language.
struct Text {
  std::string_view key;
  std::string_view text;
};

}  // namespace app::i18n
