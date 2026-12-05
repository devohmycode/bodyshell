// The settings and their file, settings.toml.

#include <doctest/doctest.h>

#include <filesystem>
#include <fstream>
#include <map>
#include <optional>
#include <string>

#include "settings.hpp"
#include "support.hpp"

namespace {

using namespace app::settings;

/// An environment that holds these variables and no other.
app::EnvLookup env(std::map<std::string, std::string, std::less<>> variables) {
  return [variables = std::move(variables)](std::string_view name) -> std::optional<std::string> {
    const auto found = variables.find(name);
    return found == variables.end() ? std::nullopt : std::optional<std::string>(found->second);
  };
}

std::string generic(const std::optional<std::filesystem::path>& path) {
  return path ? path->generic_string() : std::string("(none)");
}

}  // namespace

TEST_SUITE("settings") {
  TEST_CASE("the file gives each key its values") {
    CHECK(to_toml(Settings{}) == "theme = \"system\"      # system, dark, light\n"
                                 "language = \"system\"   # system, en, fr\n"
                                 "symbols = \"unicode\"   # unicode, ascii\n"
                                 "pane = true           # whether the navigation pane is unfolded\n");
  }

  TEST_CASE("the file keeps every setting and is read back") {
    const test::TempDir dir("settings");
    const std::filesystem::path path = dir.path() / "deeper" / "settings.toml";
    const Settings settings{ThemeChoice::Light, LanguageChoice::Fr, SymbolsChoice::Ascii, false};
    CHECK_FALSE(save(path, settings));
    CHECK(load(path) == settings);
    CHECK(from_toml(to_toml(settings)) == settings);
    // written beside itself first: nothing is left of that
    CHECK_FALSE(std::filesystem::exists(dir.path() / "deeper" / "settings.toml.tmp"));
    // and written again over itself
    CHECK_FALSE(save(path, Settings{}));
    CHECK(load(path) == Settings{});
  }

  TEST_CASE("a file that cannot be written says so") {
    const test::TempDir dir("unwritable");
    std::ofstream(dir.path() / "taken") << "a file where a folder is wanted";
    CHECK(save(dir.path() / "taken" / "settings.toml", Settings{}));
  }

  TEST_CASE("a missing file or an unknown value gives the default") {
    CHECK(load("this folder does not exist/settings.toml") == Settings{});
    CHECK(from_toml("this is not = = toml") == Settings{});
    CHECK(from_toml("") == Settings{});
    Settings french;
    french.language = LanguageChoice::Fr;
    CHECK(from_toml("theme = \"purple\"\nlanguage = \"fr\"\nsymbols = 3\npane = \"yes\"\n") == french);
  }

  TEST_CASE("the reader takes strings, booleans and comments, and leaves the rest") {
    const Settings read = from_toml("# my settings\r\n"
                                    "  theme = 'light'   # single quotes are strings too\r\n"
                                    "\"language\" = \"fr\"\r\n"
                                    "symbols=\"ascii\"\r\n"
                                    "pane = false\r\n"
                                    "unknown = [1, 2]\r\n");
    CHECK(read == Settings{ThemeChoice::Light, LanguageChoice::Fr, SymbolsChoice::Ascii, false});
    // a key inside a table is not a setting
    CHECK(from_toml("[other]\ntheme = \"light\"\n") == Settings{});
    // nor is a value followed by something else, or a string that never ends
    CHECK(from_toml("theme = \"light\" dark\npane = falsey\nlanguage = \"fr\n") == Settings{});
    Settings dark;
    dark.theme = ThemeChoice::Dark;
    CHECK(from_toml("theme = \"da\\u0072k\"\n") == Settings{});
    CHECK(from_toml("theme = \"dark\"\ntheme = \"light\"\n") == dark);
  }

  TEST_CASE("the variable points the settings at another folder") {
    const auto elsewhere = env({{"BODYSHELL_CONFIG_DIR", "/tmp/elsewhere"}, {"APPDATA", "C:/Users/ada/AppData/Roaming"}});
    CHECK(generic(dir(elsewhere, Platform::Windows)) == "/tmp/elsewhere");
    CHECK(generic(file(elsewhere, Platform::Other)) == "/tmp/elsewhere/settings.toml");
    // empty or unset: the app's folder in the user's configuration folder
    const auto unset = env({{"BODYSHELL_CONFIG_DIR", ""}, {"APPDATA", "C:/Users/ada/AppData/Roaming"}});
    CHECK(generic(file(unset, Platform::Windows)) == "C:/Users/ada/AppData/Roaming/bodyshell/settings.toml");
  }

  TEST_CASE("each system keeps the settings in its own folder") {
    CHECK(generic(dir(env({{"USERPROFILE", "C:/Users/ada"}}), Platform::Windows)) ==
          "C:/Users/ada/AppData/Roaming/bodyshell");
    CHECK(generic(dir(env({{"HOME", "/Users/ada"}}), Platform::MacOs)) ==
          "/Users/ada/Library/Application Support/bodyshell");
    CHECK(generic(dir(env({{"HOME", "/home/ada"}}), Platform::Other)) == "/home/ada/.config/bodyshell");
    CHECK(generic(dir(env({{"HOME", "/home/ada"}, {"XDG_CONFIG_HOME", "/home/ada/etc"}}), Platform::Other)) ==
          "/home/ada/etc/bodyshell");
    // a relative XDG_CONFIG_HOME is not valid
    CHECK(generic(dir(env({{"HOME", "/home/ada"}, {"XDG_CONFIG_HOME", "etc"}}), Platform::Other)) ==
          "/home/ada/.config/bodyshell");
    // a system that names no folder has no settings file
    CHECK_FALSE(file(env({}), Platform::Other));
    CHECK_FALSE(file(env({}), Platform::Windows));
  }

  TEST_CASE("restoring the defaults keeps the language and the pane") {
    const Settings settings{ThemeChoice::Light, LanguageChoice::Fr, SymbolsChoice::Ascii, false};
    Settings expected;
    expected.language = LanguageChoice::Fr;
    expected.pane = false;
    CHECK(settings.restored() == expected);
  }

  TEST_CASE("a path under the home folder is shown with a tilde") {
    const auto home = env({{"HOME", "/home/ada"}});
    const std::string separator(1, static_cast<char>(std::filesystem::path::preferred_separator));
    CHECK(shown("/home/ada/.config/bodyshell/settings.toml", home, Platform::Other) ==
          "~" + separator + std::filesystem::path(".config/bodyshell/settings.toml").make_preferred().string());
    CHECK(shown("/etc/bodyshell/settings.toml", home, Platform::Other) ==
          std::filesystem::path("/etc/bodyshell/settings.toml").string());
    CHECK(shown("/home/ada", home, Platform::Other) == std::filesystem::path("/home/ada").string());
  }
}
