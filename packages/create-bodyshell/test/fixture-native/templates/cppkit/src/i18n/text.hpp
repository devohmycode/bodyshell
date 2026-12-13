// One text of a catalogue.
#pragma once

#include <string_view>

namespace kit {

struct Text {
  std::string_view key;
  std::string_view text;
};

}  // namespace kit
