// The texts of a language, and the footer every screen ends with.
#include "ui.hpp"

#include "i18n/en.hpp"
#include "i18n/fr.hpp"

#include <span>

namespace kit {

std::string_view tr(bool french, std::string_view key) {
  for (const Text& text : french ? std::span<const Text>(fr) : std::span<const Text>(en)) {
    if (text.key == key) {
      return text.text;
    }
  }
  return key;
}

std::string_view footer(bool french) {
  return tr(french, "base.footer");
}

}  // namespace kit
