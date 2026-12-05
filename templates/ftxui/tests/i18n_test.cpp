// Every text of the interface exists in both languages, with the same values, and the code uses each one.

#include <doctest/doctest.h>

#include <algorithm>
#include <filesystem>
#include <fstream>
#include <iterator>
#include <set>
#include <string>
#include <string_view>
#include <vector>

#include "i18n/i18n.hpp"

namespace {

using app::i18n::Lang;

std::set<std::string> keys_of(Lang lang) {
  std::set<std::string> keys;
  for (const app::i18n::Text& text : app::i18n::catalogue(lang)) {
    keys.emplace(text.key);
  }
  return keys;
}

/// The keys of `all` that `others` lacks, one per line.
std::string missing_from(const std::set<std::string>& all, const std::set<std::string>& others) {
  std::string list;
  for (const std::string& key : all) {
    if (others.count(key) == 0) {
      list += "\n  " + key;
    }
  }
  return list;
}

/// The names between braces in a text, sorted.
std::vector<std::string> values_in(std::string_view text) {
  std::vector<std::string> names;
  for (std::size_t open = text.find('{'); open != std::string_view::npos; open = text.find('{', open + 1)) {
    const std::size_t close = text.find('}', open);
    if (close != std::string_view::npos) {
      names.emplace_back(text.substr(open + 1, close - open - 1));
    }
  }
  std::sort(names.begin(), names.end());
  return names;
}

/// The app's sources as one text, the two catalogues aside.
std::string sources() {
  std::string all;
  const std::filesystem::path root = std::filesystem::path(BODYSHELL_SOURCE_DIR) / "src";
  for (const auto& entry : std::filesystem::recursive_directory_iterator(root)) {
    const std::filesystem::path& path = entry.path();
    const std::string name = path.filename().string();
    const std::string extension = path.extension().string();
    if (!entry.is_regular_file() || (extension != ".cpp" && extension != ".hpp") || name == "en.hpp" ||
        name == "fr.hpp") {
      continue;
    }
    std::ifstream in(path, std::ios::binary);
    all.append(std::istreambuf_iterator<char>(in), std::istreambuf_iterator<char>());
    all += '\n';
  }
  return all;
}

}  // namespace

TEST_SUITE("i18n") {
  TEST_CASE("every text of the interface exists in both languages") {
    const auto english = keys_of(Lang::En);
    const auto french = keys_of(Lang::Fr);
    CHECK(english.size() > 50);
    CHECK_MESSAGE(missing_from(english, french).empty(),
                  "texts of src/i18n/en.hpp with no French in src/i18n/fr.hpp:" << missing_from(english, french));
    CHECK_MESSAGE(missing_from(french, english).empty(),
                  "texts of src/i18n/fr.hpp that src/i18n/en.hpp does not have:" << missing_from(french, english));
  }

  TEST_CASE("a catalogue holds each key once, and no empty text") {
    for (const Lang lang : {Lang::En, Lang::Fr}) {
      const auto texts = app::i18n::catalogue(lang);
      CHECK(keys_of(lang).size() == texts.size());
      for (const app::i18n::Text& text : texts) {
        CHECK_MESSAGE(!text.text.empty(), "\"" << std::string(text.key) << "\" says nothing");
      }
    }
  }

  TEST_CASE("a text holds the same values in both languages") {
    const auto french = app::i18n::catalogue(Lang::Fr);
    for (const app::i18n::Text& english : app::i18n::catalogue(Lang::En)) {
      const auto same_key = [&](const app::i18n::Text& text) { return text.key == english.key; };
      const auto translation = std::find_if(french.begin(), french.end(), same_key);
      if (translation != french.end()) {
        CHECK_MESSAGE(values_in(english.text) == values_in(translation->text),
                      "the values of \"" << std::string(english.key) << "\" and of its French differ");
      }
    }
  }

  TEST_CASE("the code uses every text of the catalogues") {
    const std::string code = sources();
    REQUIRE_MESSAGE(code.find("tr(") != std::string::npos, "the sources were not found under " BODYSHELL_SOURCE_DIR);
    std::string unused;
    for (const app::i18n::Text& text : app::i18n::catalogue(Lang::En)) {
      if (code.find("\"" + std::string(text.key) + "\"") == std::string::npos) {
        unused += "\n  " + std::string(text.key);
      }
    }
    CHECK_MESSAGE(unused.empty(), "texts of the catalogues that the code no longer names:" << unused);
  }

  TEST_CASE("a text is found in the language asked for, English when French lacks it") {
    CHECK(app::i18n::tr(Lang::En, "page.home") == "Home");
    CHECK(app::i18n::tr(Lang::Fr, "page.home") == "Accueil");
    CHECK(app::i18n::tr(Lang::Fr, "home.welcome", {{"app", "Notes"}}) == "Bienvenue dans Notes");
    CHECK(app::i18n::name(Lang::En) == "English");
    CHECK(app::i18n::name(Lang::Fr) == "Français");
  }

  TEST_CASE("values take their place in a text") {
    CHECK(app::i18n::fill("{n} of {total}", {{"n", "3"}, {"total", "12"}}) == "3 of 12");
    CHECK(app::i18n::fill("{a} and {a}", {{"a", "{a}"}}) == "{a} and {a}");
    CHECK(app::i18n::fill("nothing to fill", {{"n", "3"}}) == "nothing to fill");
  }

  TEST_CASE("a locale gives French only when it is French") {
    CHECK(app::i18n::from_locale("fr_FR.UTF-8") == Lang::Fr);
    CHECK(app::i18n::from_locale("fr-CA") == Lang::Fr);
    CHECK(app::i18n::from_locale(" FR") == Lang::Fr);
    CHECK(app::i18n::from_locale("en_GB.UTF-8") == Lang::En);
    CHECK(app::i18n::from_locale("de_DE") == Lang::En);
    CHECK(app::i18n::from_locale("C") == Lang::En);
    CHECK(app::i18n::from_locale("") == Lang::En);
  }
}
