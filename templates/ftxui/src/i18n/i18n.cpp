#include "i18n/i18n.hpp"

#include <array>
#include <cctype>

#include "i18n/fr.hpp"

namespace app::i18n {

namespace {

using Texts = std::array<std::string_view, en.size()>;

/// The texts of a catalogue in the order of the English one; a text it lacks stays empty.
template <std::size_t N>
Texts in_english_order(const std::array<Text, N>& texts) {
  Texts out{};
  for (std::size_t i = 0; i < en.size(); ++i) {
    for (const Text& text : texts) {
      if (text.key == en[i].key) {
        out[i] = text.text;
        break;
      }
    }
  }
  return out;
}

const Texts& french() {
  static const Texts texts = in_english_order(fr);
  return texts;
}

char lower(char c) {
  return static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
}

}  // namespace

std::string_view name(Lang lang) {
  switch (lang) {
    case Lang::Fr:
      return "Français";
    case Lang::En:
      break;
  }
  return "English";
}

Lang from_locale(std::string_view locale) {
  while (!locale.empty() && std::isspace(static_cast<unsigned char>(locale.front()))) {
    locale.remove_prefix(1);
  }
  return locale.size() >= 2 && lower(locale[0]) == 'f' && lower(locale[1]) == 'r' ? Lang::Fr : Lang::En;
}

std::string_view tr(Lang lang, Key key) {
  if (lang == Lang::Fr) {
    const std::string_view text = french()[key.index()];
    if (!text.empty()) {
      return text;
    }
  }
  return en[key.index()].text;
}

std::string tr(Lang lang, Key key, Args args) {
  return fill(tr(lang, key), args);
}

std::string fill(std::string_view text, Args args) {
  std::string out(text);
  for (const auto& [name, value] : args) {
    const std::string placeholder = "{" + std::string(name) + "}";
    for (std::size_t at = out.find(placeholder); at != std::string::npos; at = out.find(placeholder, at + value.size())) {
      out.replace(at, placeholder.size(), value);
    }
  }
  return out;
}

std::span<const Text> catalogue(Lang lang) {
  switch (lang) {
    case Lang::Fr:
      return fr;
    case Lang::En:
      break;
  }
  return en;
}

}  // namespace app::i18n
