// What every component draws with: the texts of a language.
#pragma once

#include <string_view>

namespace kit {

std::string_view tr(bool french, std::string_view key);

}  // namespace kit
