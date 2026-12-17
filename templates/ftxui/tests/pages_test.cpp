// The Home, Appearance and About pages, drawn in the shell.

#include <doctest/doctest.h>

#include <cstddef>
#include <filesystem>
#include <string>

#include <ftxui/component/event.hpp>

#include "app_info.hpp"
#include "settings.hpp"
#include "shell.hpp"
#include "support.hpp"

namespace {

using app::Focus;
using app::PageId;
using app::settings::LanguageChoice;
using app::settings::Settings;
using app::settings::SymbolsChoice;
using app::settings::ThemeChoice;
using ftxui::Event;
using test::App;
using test::Rows;

}  // namespace

TEST_SUITE("pages") {
  TEST_CASE("home: narrow cards go one under the other") {
    App a;
    const Rows wide = a.draw(80, 30);
    const int row = test::row_of(wide, "┌ App shell ");
    REQUIRE(row > 0);
    CHECK(test::contains(wide[static_cast<std::size_t>(row)], "┌ Adjustable theme "));
    // each card is as tall as its own text
    CHECK(test::contains(wide[static_cast<std::size_t>(row) + 1], "│ Header, pane, status    │ │ Light or dark, colour   │"));
    CHECK(test::contains(wide[static_cast<std::size_t>(row) + 3], "└─────────────────────────┘ │ French.                 │"));

    const Rows narrow = a.draw(70, 30);
    CHECK(test::row_of(narrow, "┌ Adjustable theme ") > test::row_of(narrow, "┌ App shell "));
  }

  TEST_CASE("home: the page fits in 80 by 24 in French too") {
    Settings french;
    french.language = LanguageChoice::Fr;
    App a(french);
    const Rows s = a.draw(80, 24);
    INFO(test::joined(s));
    CHECK(test::contains(s, "Bienvenue dans " + std::string(app::kAppName)));
    CHECK(test::contains(s, "Pour commencer"));
    CHECK(test::contains(s, "3. Compilez et lancez ctest"));
    CHECK(a->scroll().max() == 0);
    CHECK(test::trimmed(s[23]) == " ↑↓ déplacer  Entrée ouvrir  Tab focus  Ctrl+P Actions  ? aide  q quitter");
  }

  TEST_CASE("appearance: the language list opens and chooses with the keys") {
    Settings english;
    english.language = LanguageChoice::En;
    App a(english);
    a.focus(PageId::Appearance, 1);
    a.press({Event::Return});
    const Rows s = a.draw(80, 30);
    INFO(test::joined(s));
    CHECK(test::contains(s, "System (English)"));
    CHECK(test::contains(s, "▸ English"));
    CHECK(test::contains(s, "Français"));
    // the status bar says what the keys do while the list is open
    CHECK(test::trimmed(s[29]) == " ↑↓ move  Enter choose  Esc close");
    // ↑ ↓ stay in the list
    a.press({Event::ArrowDown, Event::ArrowDown});
    CHECK(a->page().control == 1);
    a.press({Event::Return});
    CHECK(a->settings().language == LanguageChoice::Fr);
    CHECK_FALSE(test::contains(a.draw(80, 30), "System (English)"));
    CHECK(test::contains(a.draw(80, 30), "[ Français"));

    // Esc closes the list and stays on the page; the next Esc goes back to the pane
    a.press({Event::Return, Event::Escape});
    CHECK(a->focus() == Focus::Content);
    a.press({Event::Escape});
    CHECK(a->focus() == Focus::Pane);

    // Tab leaves the list, which closes behind the focus
    a.press({Event::Tab, Event::Tab, Event::Return, Event::Tab});
    CHECK(a->page().control == 2);
    CHECK_FALSE(test::contains(a.draw(80, 30), "Système (English)"));
  }

  TEST_CASE("appearance: symbols switch to ASCII, and a forced ASCII says why") {
    App a;
    a.focus(PageId::Appearance, 2);
    a.press({Event::ArrowRight});
    CHECK(a->settings().symbols == SymbolsChoice::Ascii);
    const Rows s = a.draw();
    CHECK(test::starts_with(s[1], "+-"));
    CHECK(test::contains(s, "( ) Unicode  (*) ASCII"));

    app::terminal::Env forced = test::plain_env();
    forced.ascii_forced = true;
    App b(Settings{}, forced);
    b->open(PageId::Appearance);
    CHECK(test::contains(b.draw(100, 30), "ASCII is forced by BODYSHELL_ASCII"));
  }

  TEST_CASE("appearance: the page says where the colour depth comes from") {
    const auto page_with = [](app::ColorDepth depth, std::string_view from) {
      app::terminal::Env env = test::plain_env();
      env.depth = depth;
      env.depth_from = from;
      App a(Settings{}, env);
      a->open(PageId::Appearance);
      return a.draw(120, 40);
    };
    const Rows windows_terminal = page_with(app::ColorDepth::TrueColor, "WT_SESSION");
    CHECK(test::contains(windows_terminal, "truecolor (from WT_SESSION)"));
    const Rows xterm = page_with(app::ColorDepth::Ansi256, "TERM");
    CHECK(test::contains(xterm, "256 colours (from TERM)"));
    CHECK(test::ends_with(xterm[0], "dark · English · 256 colours "));
    CHECK(test::contains(page_with(app::ColorDepth::Ansi16, ""), "Colours                      16 colours"));
    const Rows none = page_with(app::ColorDepth::NoColor, "NO_COLOR");
    CHECK(test::contains(none, "no colour (NO_COLOR)"));
    CHECK(test::ends_with(none[0], "dark · English · no colour "));
  }

  TEST_CASE("appearance: a value that does not fit beside its label goes under it") {
    Settings french;
    french.language = LanguageChoice::Fr;
    App a(french);
    a->open(PageId::Appearance);
    // at 80 columns the theme's choices fit beside their label, in French too
    const Rows wide = a.draw(80, 40);
    INFO(test::joined(wide));
    const int beside = test::row_of(wide, "│ Thème");
    REQUIRE(beside > 0);
    CHECK(test::contains(wide[static_cast<std::size_t>(beside)], "(•) Système  ( ) Sombre  ( ) Clair"));
    // at 70 they do not: they go under it, two columns in
    const Rows narrow = a.draw(70, 40);
    INFO(test::joined(narrow));
    const int label = test::row_of(narrow, "│ Thème");
    REQUIRE(label > 0);
    CHECK_FALSE(test::contains(narrow[static_cast<std::size_t>(label)], "( )"));
    CHECK(test::contains(narrow[static_cast<std::size_t>(label) + 1], "│   (•) Système  ( ) Sombre  ( ) Clair"));
    // a long value wraps beside its label
    const int file = test::row_of(narrow, "│ Fichier de réglages");
    REQUIRE(file > 0);
    CHECK(test::contains(narrow[static_cast<std::size_t>(file)], "aucun : le système n'a"));
  }

  TEST_CASE("appearance: a click on the box opens the language list, a click on a value chooses it") {
    Settings english;
    english.language = LanguageChoice::En;
    App a(english);
    a->open(PageId::Appearance);
    const Rows s = a.draw(120, 40);
    const int row = test::row_of(s, "[ English");
    REQUIRE(row > 0);
    const int column = test::column_of(s[static_cast<std::size_t>(row)], "[ English");
    a.click(column + 3, row);
    CHECK(a->focus() == Focus::Content);
    CHECK(a->page().control == 1);
    const Rows open = a.draw(120, 40);
    CHECK(test::contains(open[static_cast<std::size_t>(row) + 3], "Français"));
    a.click(column + 3, row + 3);
    CHECK(a->settings().language == LanguageChoice::Fr);
    CHECK_FALSE(test::contains(a.draw(120, 40), "Système (English)"));
  }

  TEST_CASE("about: the page names the app, its version, what it runs on and its settings file") {
    // the page only shows the settings file, never writes it: a short path, which fits on its row on every system
    // (a temporary folder's path can be long enough to wrap)
    const std::filesystem::path file = std::filesystem::path("config") / "settings.toml";
    App a(Settings{}, test::plain_env(), file);
    a->open(PageId::About);
    const Rows s = a.draw(140, 30);
    INFO(test::joined(s));
    CHECK(test::contains(s, "Name"));
    CHECK(test::contains(s, std::string(app::kAppName)));
    CHECK(test::contains(s, std::string(app::kAppVersion)));
    CHECK(test::contains(s, "C++20 (" + app::compiler() + ") and FTXUI " + std::string(app::kFtxuiVersion)));
    CHECK(test::contains(s, "unknown terminal, truecolor"));
    CHECK(test::contains(s, file.string()));
    CHECK(test::contains(s, "THIRD_PARTY_NOTICES.md"));
    CHECK(test::contains(s, "Made from the ftxui template of create-bodyshell."));
    // nothing to press on this page: the arrows scroll it
    a.press({Event::Tab});
    CHECK(a->focus() == Focus::Content);
    CHECK(test::contains(a.draw(140, 30)[29], "↑↓ scroll"));
  }
}
