// The interface's languages: English, the reference, and French.
//
// Every text the interface shows has a key and its words in each catalogue: en.hpp (English) and fr.hpp
// (French). The code names a text by its key, always written as a literal: `tr(lang, "page.home")`, or
// `tr(lang, "home.welcome", {{"app", name}})` for a text with values (each `{name}` given beside it). A key is
// checked when the code is compiled: one the English catalogue does not hold stops the build at the line that
// names it. A text French lacks shows in English; the i18n tests list it, and the texts nothing uses any more.
//
// The language is a setting (Appearance > Language): English, French, or the system's (`LC_ALL`, `LC_MESSAGES`,
// then `LANG`, and the user's language on Windows; English when it is not French). To add one: a value in `Lang`,
// its catalogue beside fr.hpp, with its name under `lang.name`, and its lines in `tr()` and `catalogue()` (i18n.cpp).
#pragma once

#include <cstddef>
#include <initializer_list>
#include <span>
#include <string>
#include <string_view>
#include <utility>

#include "i18n/en.hpp"
#include "i18n/text.hpp"

namespace app::i18n {

/// A language of the interface.
enum class Lang { En, Fr };

/// The language's name, in itself.
[[nodiscard]] std::string_view name(Lang lang);

/// The language a locale names (`fr_FR.UTF-8`, `fr-CA`, `en_US`): French when it starts with `fr`, else English.
[[nodiscard]] Lang from_locale(std::string_view locale);

namespace detail {

/// Not a constant expression: when the compiler names this function in an error, the key on that line is not
/// in the English catalogue (src/i18n/en.hpp).
inline void this_text_is_not_in_the_english_catalogue() {}

/// Where a key is in the English catalogue.
constexpr std::size_t index_of(std::string_view key) {
  for (std::size_t i = 0; i < en.size(); ++i) {
    if (en[i].key == key) {
      return i;
    }
  }
  this_text_is_not_in_the_english_catalogue();
  return 0;
}

}  // namespace detail

/// The key of a text, found in the English catalogue when the code is compiled. It is made from a literal:
/// `tr(lang, "page.home")`, or `constexpr Key kTabs[] = {"gallery.tab.general", …}` for keys kept in a table.
class Key {
 public:
  template <std::size_t N>
  // NOLINTNEXTLINE(google-explicit-constructor): a literal is a key
  consteval Key(const char (&key)[N]) : index_(detail::index_of(std::string_view(key, N - 1))) {}

  /// Its place in the English catalogue.
  [[nodiscard]] constexpr std::size_t index() const { return index_; }

 private:
  std::size_t index_;
};

/// The text of a key in a language: the catalogue's, else the English one.
[[nodiscard]] std::string_view tr(Lang lang, Key key);

/// The values of a text: each name and what replaces its `{name}`.
using Args = std::initializer_list<std::pair<std::string_view, std::string_view>>;

/// `tr`, then each `{name}` of the text replaced by its value.
[[nodiscard]] std::string tr(Lang lang, Key key, Args args);

/// Each `{name}` of a text replaced by its value.
[[nodiscard]] std::string fill(std::string_view text, Args args);

/// The catalogue of a language, as its file writes it (for the tests).
[[nodiscard]] std::span<const Text> catalogue(Lang lang);

}  // namespace app::i18n
