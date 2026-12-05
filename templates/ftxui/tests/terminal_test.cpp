// What the environment says of the terminal, and the terminal given back after an error.

#include <doctest/doctest.h>

#include <map>
#include <optional>
#include <sstream>
#include <stdexcept>
#include <string>

#include "terminal.hpp"

namespace {

using app::ColorDepth;
using app::i18n::Lang;
using app::terminal::Env;

using Variables = std::map<std::string, std::string, std::less<>>;

/// What an environment with these variables and no other says, on a system that is not Windows.
Env env(Variables variables, bool windows = false, std::optional<std::string> os_locale = std::nullopt) {
  const auto lookup = [&](std::string_view name) -> std::optional<std::string> {
    const auto found = variables.find(name);
    return found == variables.end() ? std::nullopt : std::optional<std::string>(found->second);
  };
  return app::terminal::from(lookup, windows, os_locale);
}

}  // namespace

TEST_SUITE("terminal") {
  TEST_CASE("the colour depth follows NO_COLOR, COLORTERM, WT_SESSION, then TERM") {
    CHECK(env({{"COLORTERM", "truecolor"}, {"TERM", "xterm-256color"}}).depth == ColorDepth::TrueColor);
    CHECK(env({{"COLORTERM", "24bit"}}).depth == ColorDepth::TrueColor);
    CHECK(env({{"COLORTERM", "TrueColor"}}).depth_from == "COLORTERM");
    // Windows Terminal draws 24-bit colours but sets neither COLORTERM nor TERM
    const Env windows_terminal = env({{"WT_SESSION", "5a1b"}, {"TERM", "xterm-256color"}});
    CHECK(windows_terminal.depth == ColorDepth::TrueColor);
    CHECK(windows_terminal.depth_from == "WT_SESSION");
    CHECK(env({{"COLORTERM", "truecolor"}, {"WT_SESSION", "5a1b"}}).depth_from == "COLORTERM");
    CHECK(env({{"WT_SESSION", ""}}).depth == ColorDepth::Ansi16);
    const Env xterm = env({{"TERM", "xterm-256color"}});
    CHECK(xterm.depth == ColorDepth::Ansi256);
    CHECK(xterm.depth_from == "TERM");
    CHECK(env({{"TERM", "xterm"}}).depth == ColorDepth::Ansi16);
    CHECK(env({}).depth == ColorDepth::Ansi16);
    CHECK(env({}).depth_from.empty());
    // NO_COLOR, whatever its value, turns every colour off
    const Env no_color = env({{"NO_COLOR", ""}, {"COLORTERM", "truecolor"}});
    CHECK(no_color.depth == ColorDepth::NoColor);
    CHECK(no_color.depth_from == "NO_COLOR");
    CHECK(env({{"NO_COLOR", "1"}, {"WT_SESSION", "5a1b"}}).depth == ColorDepth::NoColor);
  }

  TEST_CASE("ASCII comes from the variable or a locale without UTF-8") {
    CHECK_FALSE(env({{"LANG", "en_US.UTF-8"}}).ascii_forced);
    CHECK_FALSE(env({}).ascii_forced);
    CHECK(env({{"BODYSHELL_ASCII", "1"}, {"LANG", "en_US.UTF-8"}}).ascii_forced);
    CHECK_FALSE(env({{"BODYSHELL_ASCII", "0"}}).ascii_forced);
    CHECK_FALSE(env({{"BODYSHELL_ASCII", ""}}).ascii_forced);
    CHECK(env({{"LANG", "C"}}).ascii_forced);
    CHECK(env({{"LC_ALL", "POSIX"}, {"LANG", "en_US.UTF-8"}}).ascii_forced);
    CHECK_FALSE(env({{"LC_CTYPE", "fr_FR.utf8"}, {"LANG", "C"}}).ascii_forced);
    // the console of Windows takes Unicode
    CHECK_FALSE(env({{"LANG", "C"}}, true).ascii_forced);
  }

  TEST_CASE("the system language reads LC_ALL, LC_MESSAGES, then LANG, then Windows") {
    CHECK(env({{"LANG", "fr_FR.UTF-8"}}).lang == Lang::Fr);
    CHECK(env({{"LC_MESSAGES", "en_US.UTF-8"}, {"LANG", "fr_FR.UTF-8"}}).lang == Lang::En);
    CHECK(env({{"LC_ALL", "fr_CA.UTF-8"}, {"LC_MESSAGES", "en_US.UTF-8"}}).lang == Lang::Fr);
    CHECK(env({{"LANG", "de_DE.UTF-8"}}).lang == Lang::En);
    CHECK(env({}).lang == Lang::En);
    CHECK(env({}, true, "fr-FR").lang == Lang::Fr);
    CHECK(env({{"LANG", "en_US.UTF-8"}}, true, "fr-FR").lang == Lang::En);
    // the user's language on Windows is not asked elsewhere
    CHECK(env({}, false, "fr-FR").lang == Lang::En);
  }

  TEST_CASE("the background is light only when COLORFGBG says so") {
    CHECK(env({}).dark);
    CHECK(env({{"COLORFGBG", "15;0"}}).dark);
    CHECK_FALSE(env({{"COLORFGBG", "0;15"}}).dark);
    CHECK_FALSE(env({{"COLORFGBG", "0;default;7"}}).dark);
    CHECK(env({{"COLORFGBG", "0;8"}}).dark);
    CHECK(env({{"COLORFGBG", "nonsense"}}).dark);
  }

  TEST_CASE("the terminal gives its name where it has one") {
    CHECK(env({{"TERM_PROGRAM", "WezTerm"}, {"TERM", "xterm-256color"}}).terminal == "WezTerm");
    CHECK(env({{"WT_SESSION", "5a1b"}}).terminal == "Windows Terminal");
    CHECK(env({{"TERM", "xterm-256color"}}).terminal == "xterm-256color");
    CHECK(env({}).terminal.empty());
  }

  TEST_CASE("an error nothing caught gives the terminal back first") {
    std::ostringstream errors;
    int restored = 0;
    const auto restore = [&] {
      ++restored;
      errors << "<terminal given back>";
    };
    CHECK(app::terminal::run_guarded([] { throw std::runtime_error("the page could not be drawn"); }, restore,
                                     errors) == 1);
    CHECK(restored == 1);
    // the message comes after, on a terminal that can show it
    CHECK(errors.str() == "<terminal given back>error: the page could not be drawn\n");

    CHECK(app::terminal::run_guarded([] { throw 42; }, restore, errors) == 1);
    CHECK(restored == 2);

    // an app that leaves by itself is not disturbed
    std::ostringstream quiet;
    CHECK(app::terminal::run_guarded([] {}, restore, quiet) == 0);
    CHECK(restored == 2);
    CHECK(quiet.str().empty());
  }

  TEST_CASE("giving the terminal back leaves the alternate screen and shows the cursor") {
    const std::string_view sequence = app::terminal::restore_sequence();
    CHECK(sequence.find("\x1b[?1049l") != std::string_view::npos);
    CHECK(sequence.find("\x1b[?25h") != std::string_view::npos);
    CHECK(sequence.find("\x1b[?1003l") != std::string_view::npos);
    CHECK(sequence.find("\x1b[0m") != std::string_view::npos);
  }
}
