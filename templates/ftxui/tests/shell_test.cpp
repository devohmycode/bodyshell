// The shell, drawn on FTXUI's screen in memory: its layout at 80 × 24 and 120 × 40, the keys, the mouse, the
// terminal's size, the colour depths, and the settings found again at the next launch.

#include <doctest/doctest.h>

#include <chrono>
#include <cstddef>
#include <filesystem>
#include <fstream>
#include <iterator>
#include <string>

#include <ftxui/component/event.hpp>
#include <ftxui/screen/color.hpp>

#include "app_info.hpp"
#include "components/toast.hpp"
#include "settings.hpp"
#include "shell.hpp"
#include "support.hpp"
#include "text.hpp"

namespace {

using namespace std::chrono_literals;
using app::Focus;
using app::PageId;
using app::settings::LanguageChoice;
using app::settings::Settings;
using app::settings::SymbolsChoice;
using app::settings::ThemeChoice;
using ftxui::Event;
using test::App;
using test::Rows;

const std::string kName(app::kAppName);

/// The header's left part on a page: the mark, the app's name, the page.
std::string header(std::string_view chevron, std::string_view page) {
  const char first = kName.front();
  const std::string mark(1, first >= 'a' && first <= 'z' ? static_cast<char>(first - 'a' + 'A') : first);
  return " " + mark + " " + kName + "  " + std::string(chevron) + "  " + std::string(page);
}

/// The row of the pane that holds a page, in a shell drawn with its pane.
int pane_row(const App& a, PageId page) {
  const auto& pages = a->pages();
  for (std::size_t i = 0; i < pages.size(); ++i) {
    if (pages[i]->id() == page) {
      return 3 + static_cast<int>(i);
    }
  }
  return -1;
}

}  // namespace

TEST_SUITE("shell") {
  TEST_CASE("the action palette searches in the current language and returns focus on Escape") {
    for (const int width : {80, 120}) {
      const int height = width == 80 ? 24 : 40;
      for (const auto language : {LanguageChoice::En, LanguageChoice::Fr}) {
        Settings settings;
        settings.language = language;
        settings.symbols = SymbolsChoice::Ascii;
        auto env = test::plain_env();
        env.depth = app::ColorDepth::NoColor;
        App a(settings, env);
        a.draw(width, height);
        const auto before = a->focus();
        a.press({Event::CtrlP});
        const auto palette = test::joined(a.draw(width, height));
        CHECK(palette.find(language == LanguageChoice::En ? "Search (" : "Rechercher (") != std::string::npos);
        if (width == 120) {
          CHECK(palette.find(language == LanguageChoice::En ? "This page" : "Cette page") != std::string::npos);
        }
        a.type("qqzz");
        const auto empty = test::joined(a.draw(width, height));
        CHECK(empty.find(language == LanguageChoice::En ? "No matches" : "Aucun résultat") != std::string::npos);
        a.press({Event::Escape});
        CHECK(a->focus() == before);
        const bool dark = a->dark();
        a.press({Event::CtrlP});
        a.type(language == LanguageChoice::En ? "SWITCH THE" : "Changer de th");
        a.press({Event::Return});
        CHECK(a->dark() != dark);
        a.press({Event::CtrlP, Event::CtrlC});
        CHECK(a->quit_requested());
      }
    }
  }

  TEST_CASE("the shell fits in 80 by 24") {
    App a;
    const Rows s = a.draw(80, 24);
    INFO(test::joined(s));
    REQUIRE(s.size() == 24u);
    for (const std::string& row : s) {
      CHECK(app::text::width(row) == 80);
    }
    CHECK(test::starts_with(s[0], header("›", "Home")));
    CHECK(test::ends_with(s[0], "dark · English "));
    // the pane is 20 columns wide, the content takes the rest
    CHECK(test::head(s[1], 21) == "┌─ Pages ──────────┐┌");
    CHECK(test::ends_with(s[1], "┐"));
    CHECK(test::starts_with(s[22], "└"));
    CHECK(test::ends_with(s[22], "┘"));
    CHECK(test::head(s[3], 20) == "│ ▸ Home           │");
    for (const auto& page : a->pages()) {
      CHECK(test::contains(s[static_cast<std::size_t>(pane_row(a, page->id()))], a->tr(page->title())));
    }
    CHECK(test::contains(s[3], "│ Welcome to " + kName));
    CHECK(test::trimmed(s[23]) == " ↑↓ move  Enter open  Tab focus  Ctrl+P Actions  Ctrl+B pane  ? help  q quit");
    // the whole Home page is in view: the cards and the first steps, with no scroll bar
    for (const char* text : {"┌ App shell ", "┌ Adjustable theme ", "Getting started", "3. Build and run ctest"}) {
      CHECK_MESSAGE(test::contains(s, text), text << " is on the 80 x 24 screen");
    }
    CHECK(a->scroll().max() == 0);
    CHECK_FALSE(test::contains(s, "█"));
  }

  TEST_CASE("the Appearance page at 120 by 40 follows the drawing") {
    Settings settings;
    settings.theme = ThemeChoice::Dark;
    settings.language = LanguageChoice::En;
    App a(settings);
    a.focus(PageId::Appearance, 0);
    const Rows s = a.draw(120, 40);
    INFO(test::joined(s));
    CHECK(test::starts_with(s[0], header("›", "Appearance")));
    CHECK(test::ends_with(s[0], "dark · English · truecolor "));
    // the pane is 26 columns wide
    CHECK(test::head(s[1], 27) == "┌─ Pages ────────────────┐┌");
    CHECK(test::contains(s[static_cast<std::size_t>(pane_row(a, PageId::Appearance))], "│ ▸ Appearance"));
    CHECK(test::contains(s[3], "│ Appearance"));
    CHECK(test::contains(s[5], "│ Theme                        ( ) System   (•) Dark   ( ) Light"));
    CHECK(test::contains(s[6], "│   Light or dark colours; System follows the terminal's own background."));
    CHECK(test::contains(s[8], "│ Language                     [ English              ▾ ]"));
    CHECK(test::contains(s[9], "│   System follows the language of the device (LANG). Texts change at once."));
    CHECK(test::contains(s[11], "│ Symbols                      (•) Unicode   ( ) ASCII"));
    CHECK(test::contains(s[14], "│ Colours                      truecolor (from COLORTERM)"));
    CHECK(test::contains(s[17], "│ ─────────"));
    CHECK(test::contains(s[18], "│ Settings file                none: the system has no configuration folder"));
    CHECK(test::contains(s[19], "BODYSHELL_CONFIG_DIR points the app at another folder."));
    CHECK(test::contains(s[21], "│ [ Restore the defaults ]"));
    CHECK(test::trimmed(s[39]) ==
          " ↑↓ move  ←→ change  Enter choose  Tab focus  Esc back  Ctrl+P Actions  Ctrl+B pane  ? help  q quit");
  }

  TEST_CASE("a terminal too small shows only a message, until there is room") {
    App a;
    const Rows small = a.draw(59, 20);
    CHECK(test::contains(small, "The terminal is too small (60 × 20 at least)"));
    CHECK_FALSE(test::contains(small, "Pages"));
    CHECK(test::contains(a.draw(60, 19), "too small"));
    CHECK(test::contains(a.draw(30, 5), "too small"));
    // back as soon as there is room
    const Rows fits = a.draw(60, 20);
    CHECK(test::contains(fits[0], kName));
    CHECK(test::contains(fits[19], "q quit"));
    CHECK_FALSE(test::contains(fits, "too small"));
  }

  TEST_CASE("the pane folds below 70 columns and with Ctrl+B") {
    App a;
    CHECK_FALSE(test::contains(a.draw(69, 24)[1], "Pages"));  // folded by itself
    CHECK(test::contains(a.draw(70, 24)[1], "Pages"));        // back when the terminal widens again
    a.press({Event::CtrlB});
    CHECK_FALSE(test::contains(a.draw(80, 24)[1], "Pages"));
    CHECK_FALSE(a->settings().pane);  // the fold is a setting
    CHECK(a->focus() == Focus::Content);
    CHECK_FALSE(test::contains(a.draw(120, 24)[1], "Pages"));  // a pane the user folded stays folded
    a.press({Event::CtrlB});
    CHECK(test::contains(a.draw(120, 24)[1], "Pages"));
    // below 70 columns, Ctrl+B shows the pane for now
    a.draw(65, 24);
    a.press({Event::CtrlB});
    CHECK(test::contains(a.draw(65, 24)[1], "Pages"));
    CHECK(a->settings().pane);
    // the content takes the whole width without the pane
    a.press({Event::CtrlB});
    const Rows folded = a.draw(65, 24);
    CHECK(test::starts_with(folded[1], "┌────"));
    CHECK(test::contains(folded[3], "│ Welcome to"));
  }

  TEST_CASE("the keys open pages and move the focus") {
    App a;
    a.draw();
    const int last = static_cast<int>(a->pages().size()) - 1;
    a.press(Event::ArrowDown, 9);
    CHECK(a->cursor() == last);
    a.press({Event::Return});
    CHECK(a->page().id() == a->pages().back()->id());
    a.press({Event::Character('k'), Event::Character(' ')});
    CHECK(a->page().id() == a->pages()[static_cast<std::size_t>(last) - 1]->id());
    a.press({Event::Home, Event::Return});
    CHECK(a->page().id() == PageId::Home);
    a.press({a.key_of(PageId::Appearance)});
    CHECK(a->page().id() == PageId::Appearance);
    CHECK(a->cursor() == pane_row(a, PageId::Appearance) - 3);
    a.press({Event::Character('9')});  // no ninth page: nothing happens
    CHECK(a->page().id() == PageId::Appearance);

    // Tab goes through the page's controls and back to the pane
    const int count = static_cast<int>(a->page().controls().size());
    a.press({Event::Tab});
    CHECK(a->focus() == Focus::Content);
    CHECK(a->page().control == 0);
    a.press({Event::ArrowDown, Event::Character('j')});
    CHECK(a->page().control == 2);
    a.press(Event::Tab, count - 2);
    CHECK(a->focus() == Focus::Pane);
    a.press({Event::TabReverse});
    CHECK(a->focus() == Focus::Content);
    CHECK(a->page().control == count - 1);
    a.press({Event::ArrowUp});
    CHECK(a->page().control == count - 2);
    a.press({Event::Escape});
    CHECK(a->focus() == Focus::Pane);

    // without the pane, Tab goes round the controls
    a.press({Event::CtrlB});
    CHECK(a->focus() == Focus::Content);
    a.press({Event::Tab, Event::Tab});
    CHECK(a->page().control == 0);
    a.press({Event::TabReverse});
    CHECK(a->page().control == count - 1);
    a.press({Event::Escape});
    CHECK(a->focus() == Focus::Content);
  }

  TEST_CASE("q and Ctrl+C quit") {
    App a;
    int quits = 0;
    a->on_quit = [&] { ++quits; };
    CHECK_FALSE(a->quit_requested());
    a.press({Event::Character('q')});
    CHECK(a->quit_requested());
    CHECK(quits == 1);

    App b;
    b.press({Event::CtrlC});
    CHECK(b->quit_requested());

    // also from the help, where the other keys do nothing
    App c;
    c.press({Event::Character('?'), Event::Character('2'), Event::Tab});
    CHECK(c->page().id() == PageId::Home);
    CHECK_FALSE(c->quit_requested());
    c.press({Event::Character('q')});
    CHECK(c->quit_requested());
  }

  TEST_CASE("a changed setting is found at the next launch") {
    const test::TempDir dir("launch");
    const std::filesystem::path path = dir.path() / "settings.toml";
    {
      App a(app::settings::load(path), test::plain_env(), path);
      a.focus(PageId::Appearance, 0);
      a.press({Event::ArrowRight, Event::ArrowRight});
      CHECK(a->settings().theme == ThemeChoice::Light);
    }
    {
      // closed before the next launch writes the file: Windows does not replace a file that is open
      std::ifstream in(path, std::ios::binary);
      const std::string text((std::istreambuf_iterator<char>(in)), std::istreambuf_iterator<char>());
      CHECK(test::contains(text, "theme = \"light\""));
    }
    // the next launch
    App b(app::settings::load(path), test::plain_env(), path);
    CHECK(test::ends_with(b.draw()[0], "light · English "));
    // the folded pane is kept too
    b.press({Event::CtrlB});
    App c(app::settings::load(path), test::plain_env(), path);
    CHECK_FALSE(c->settings().pane);
    CHECK_FALSE(test::contains(c.draw()[1], "Pages"));
  }

  TEST_CASE("a settings file that cannot be written is told in a notification") {
    const test::TempDir dir("unwritable");
    std::ofstream(dir.path() / "taken") << "a file where a folder is wanted";
    App a(Settings{}, test::plain_env(), dir.path() / "taken" / "settings.toml");
    a.focus(PageId::Appearance, 0);
    a.press({Event::ArrowRight});
    CHECK(a->settings().theme == ThemeChoice::Dark);  // the setting applies all the same
    CHECK(test::contains(a.draw(100, 30), "The settings could not be saved:"));
  }

  TEST_CASE("the language changes at once") {
    Settings english;
    english.language = LanguageChoice::En;
    App a(english);
    a.focus(PageId::Appearance, 1);
    a.press({Event::ArrowRight});
    CHECK(a->settings().language == LanguageChoice::Fr);
    const Rows s = a.draw();
    CHECK(test::contains(s[0], "Apparence"));
    CHECK(test::ends_with(s[0], "sombre · Français · truecolor "));
    CHECK(test::contains(s, "Thème"));
    CHECK(test::contains(s[23], "Tab focus"));
    CHECK(test::contains(s[3], "Accueil"));

    // System follows the system's language
    app::terminal::Env french = test::plain_env();
    french.lang = app::i18n::Lang::Fr;
    App b(Settings{}, french);
    CHECK(test::contains(b.draw()[0], "Accueil"));
  }

  TEST_CASE("colours follow the depth, and NO_COLOR turns them off") {
    const auto with_depth = [](app::ColorDepth depth) {
      app::terminal::Env env = test::plain_env();
      env.depth = depth;
      return env;
    };
    {
      App a(Settings{}, with_depth(app::ColorDepth::NoColor));
      const ftxui::Screen screen = a.screen();
      const ftxui::Color none = ftxui::Color::Default;
      bool colourless = true;
      for (int y = 0; y < screen.dimy(); ++y) {
        for (int x = 0; x < screen.dimx(); ++x) {
          const ftxui::Cell& cell = screen.CellAt(x, y);
          colourless = colourless && cell.foreground_color == none && cell.background_color == none;
        }
      }
      CHECK(colourless);
      CHECK(screen.CellAt(3, 3).inverted);  // the focused row is in reverse video
      CHECK(screen.CellAt(3, 0).bold);      // the app's name
    }
    {
      App a(Settings{}, with_depth(app::ColorDepth::Ansi256));
      const ftxui::Screen screen = a.screen();
      CHECK(screen.CellAt(40, 20).background_color == ftxui::Color(static_cast<ftxui::Color::Palette256>(234)));
      CHECK(screen.CellAt(40, 23).foreground_color == ftxui::Color(static_cast<ftxui::Color::Palette256>(247)));
    }
    {
      Settings light;
      light.theme = ThemeChoice::Light;
      App a(light);
      const ftxui::Screen screen = a.screen();
      CHECK(screen.CellAt(40, 20).background_color == ftxui::Color::RGB(0xF4, 0xF5, 0xF7));
      CHECK(screen.CellAt(40, 20).foreground_color == ftxui::Color::RGB(0x1F, 0x23, 0x29));
      // the selected row of the focused pane: background on accent
      CHECK(screen.CellAt(3, 3).background_color == ftxui::Color::RGB(0x2F, 0x6A, 0x85));
      CHECK(screen.CellAt(3, 3).foreground_color == ftxui::Color::RGB(0xF4, 0xF5, 0xF7));
    }
    {
      // 16 colours: the terminal's own background and text, the selection in reverse video
      App a(Settings{}, with_depth(app::ColorDepth::Ansi16));
      const ftxui::Screen screen = a.screen();
      CHECK(screen.CellAt(40, 20).background_color == ftxui::Color(ftxui::Color::Default));
      CHECK(screen.CellAt(40, 20).foreground_color == ftxui::Color(ftxui::Color::Default));
      CHECK(screen.CellAt(0, 1).foreground_color == ftxui::Color(ftxui::Color::Cyan));
      CHECK(screen.CellAt(40, 23).foreground_color == ftxui::Color(ftxui::Color::GrayDark));
      CHECK(screen.CellAt(3, 3).inverted);
    }
    {
      // System follows the terminal's background where it is known
      app::terminal::Env light = test::plain_env();
      light.dark = false;
      App a(Settings{}, light);
      CHECK(test::contains(a.draw()[0], "light · English"));
    }
  }

  TEST_CASE("ASCII draws boxes with plus, minus and bar") {
    Settings ascii;
    ascii.symbols = SymbolsChoice::Ascii;
    App a(ascii);
    const Rows s = a.draw();
    INFO(test::joined(s));
    CHECK(test::head(s[1], 21) == "+- Pages ----------++");
    CHECK(test::head(s[3], 20) == "| > Home           |");
    CHECK(test::starts_with(s[0], header(">", "Home")));
    CHECK(test::ends_with(s[0], "dark - English "));
    CHECK(test::starts_with(s[23], " Up/Down move  Enter open"));
    if (test::is_ascii({kName})) {
      CHECK(test::is_ascii(s));
    }
    // forced by the environment, whatever the setting
    app::terminal::Env forced = test::plain_env();
    forced.ascii_forced = true;
    App b(Settings{}, forced);
    CHECK(test::starts_with(b.draw()[1], "+- Pages"));
  }

  TEST_CASE("the help opens with a question mark, and Esc closes it") {
    App a;
    a.press({Event::Character('?')});
    CHECK(a->help_open());
    const Rows s = a.draw();
    CHECK(test::contains(s, " Keys "));
    CHECK(test::contains(s, "Fold or unfold the navigation pane"));
    CHECK(test::contains(s, "Esc closes this help."));
    CHECK(test::trimmed(s[23]) == " Esc close");
    a.press({Event::Escape});
    CHECK_FALSE(test::contains(a.draw(), " Keys "));
    // Enter and ? close it too
    a.press({Event::Character('?'), Event::Return});
    CHECK_FALSE(a->help_open());
    a.press({Event::Character('?'), Event::Character('?')});
    CHECK_FALSE(a->help_open());
  }

  TEST_CASE("the help fits the smallest terminal, in both languages") {
    for (const LanguageChoice language : {LanguageChoice::En, LanguageChoice::Fr}) {
      Settings settings;
      settings.language = language;
      App a(settings);
      a.press({Event::Character('?')});
      const Rows s = a.draw(60, 20);
      INFO(test::joined(s));
      const std::string_view close = a->tr("help.close");
      const int last = test::row_of(s, close);
      CHECK(last >= 0);
      // its border closes under its last line, on the screen
      CHECK(last < 19);
      if (last >= 0 && last < 19) {
        CHECK(test::contains(s[static_cast<std::size_t>(last) + 1], "└──"));
      }
      CHECK(test::contains(s, a->tr("help.mouse").substr(0, 12)));
    }
  }

  TEST_CASE("restoring the defaults asks first, and says it is done") {
    Settings settings{ThemeChoice::Light, LanguageChoice::En, SymbolsChoice::Ascii, true};
    App a(settings);
    a.press({a.key_of(PageId::Appearance), Event::TabReverse, Event::Return});
    CHECK(a->dialog_open());
    const Rows asked = a.draw();
    CHECK(test::contains(asked, "Restore the defaults?"));
    CHECK(test::contains(asked, "[ Restore ]  [ Cancel ]"));
    CHECK(test::contains(asked[23], "Enter confirm"));
    // nothing changed yet
    CHECK(a->settings() == settings);
    a.press({Event::Return});
    CHECK_FALSE(a->dialog_open());
    Settings restored;
    restored.language = LanguageChoice::En;
    CHECK(a->settings() == restored);
    CHECK(test::contains(a.draw(), "Defaults restored"));
    // the notification goes away by itself
    a.advance(2900ms);
    CHECK(test::contains(a.draw(), "Defaults restored"));
    a.advance(100ms);
    CHECK_FALSE(test::contains(a.draw(), "Defaults restored"));
    // Esc cancels, and so does the Cancel button
    a.press({Event::Return});
    CHECK(a->dialog_open());
    a.press({Event::Escape});
    CHECK_FALSE(a->dialog_open());
    a.press({Event::Return, Event::ArrowRight, Event::Return});
    CHECK_FALSE(a->dialog_open());
    CHECK_FALSE(test::contains(a.draw(), "Defaults restored"));
  }

  TEST_CASE("the mouse opens pages, presses controls and scrolls") {
    App a;
    a.draw();
    a.click(4, pane_row(a, PageId::About));
    CHECK(a->page().id() == PageId::About);
    CHECK(a->focus() == Focus::Pane);

    a->open(PageId::Appearance);
    const Rows s = a.draw(120, 40);
    const int light = test::column_of(s[5], "( ) Light");
    REQUIRE(light > 0);
    a.click(light + 2, 5);
    CHECK(a->settings().theme == ThemeChoice::Light);
    CHECK(a->focus() == Focus::Content);
    CHECK(a->page().control == 0);
    // the button, further down
    const Rows again = a.draw(120, 40);
    a.click(test::column_of(again[21], "[ Restore") + 3, 21);
    CHECK(a->page().control == 3);
    CHECK(a->dialog_open());
    // a click on a button of the dialog answers it
    const Rows asked = a.draw(120, 40);
    const int row = test::row_of(asked, "[ Cancel ]");
    a.click(test::column_of(asked[static_cast<std::size_t>(row)], "[ Cancel ]") + 2, row);
    CHECK_FALSE(a->dialog_open());

    // the wheel scrolls a page longer than the area, three rows at a time
    a.draw(80, 20);
    CHECK(a->scroll().max() > 0);
    a.wheel(40, 10, true);
    a.draw(80, 20);
    CHECK(a->scroll().offset == 3);
    a.wheel(40, 10, false);
    a.wheel(40, 10, false);
    a.draw(80, 20);
    CHECK(a->scroll().offset == 0);
    // not over the pane
    a.wheel(5, 10, true);
    CHECK(a->scroll().offset == 0);
    // the mouse going by changes nothing
    a.hover(4, 3);
    CHECK(a->page().id() == PageId::Appearance);
    CHECK(a->focus() == Focus::Content);
  }

  TEST_CASE("a page longer than the area scrolls to the control that has the focus") {
    App a;
    a.press({a.key_of(PageId::Appearance), Event::TabReverse});
    const Rows s = a.draw(70, 20);
    INFO(test::joined(s));
    CHECK(test::contains(s, "[ Restore the defaults ]"));
    CHECK(a->scroll().offset > 0);
    // a scroll bar says there is more
    bool bar = false;
    for (std::size_t row = 2; row < 19; ++row) {
      bar = bar || test::ends_with(s[row], "█");
    }
    CHECK(bar);
    // back to the first control, which comes to the top of the area (under the title and its blank row)
    a.press({Event::Tab, Event::Tab});
    CHECK(a->page().control == 0);
    const Rows top = a.draw(70, 20);
    CHECK(a->scroll().offset == 2);
    CHECK(test::row_of(top, "Theme") == 3);
  }

  TEST_CASE("Page Up and Page Down scroll the page, and so do the arrows on a page without controls") {
    App a;
    a.press({Event::Tab});
    CHECK(a->focus() == Focus::Content);
    a.draw(60, 20);
    const int max = a->scroll().max();
    REQUIRE(max > 0);
    CHECK(test::contains(a.draw(60, 20)[19], "↑↓ scroll"));
    a.press({Event::ArrowDown});
    a.draw(60, 20);
    CHECK(a->scroll().offset == 1);
    a.press({Event::Character('k')});
    a.draw(60, 20);
    CHECK(a->scroll().offset == 0);
    a.press({Event::End});
    a.draw(60, 20);
    CHECK(a->scroll().offset == max);
    a.press({Event::Home});
    CHECK(a->scroll().offset == 0);
    a.press({Event::PageDown});
    a.draw(60, 20);
    CHECK(a->scroll().offset == max);
    a.press({Event::PageUp});
    a.draw(60, 20);
    CHECK(a->scroll().offset == 0);
  }

  TEST_CASE("the status bar keeps the keys that matter most when it is narrow") {
    App a;
    a.focus(PageId::Appearance, 0);
    const std::string wide = test::trimmed(a.draw(120, 24)[23]);
    CHECK(wide == " ↑↓ move  ←→ change  Enter choose  Tab focus  Esc back  Ctrl+P Actions  Ctrl+B pane  ? help  q quit");
    const std::string narrow = test::trimmed(a.draw(60, 24)[23]);
    CHECK(app::text::width(narrow) <= 60);
    CHECK(test::contains(narrow, "←→ change"));
    CHECK(test::contains(narrow, "? help"));
    CHECK(test::contains(narrow, "q quit"));
    CHECK_FALSE(test::contains(narrow, "Ctrl+B"));
  }

  TEST_CASE("the pane is 20 columns at 80 and 26 at 120") {
    CHECK(app::pane_width(60) == 20);
    CHECK(app::pane_width(80) == 20);
    CHECK(app::pane_width(100) == 23);
    CHECK(app::pane_width(120) == 26);
    CHECK(app::pane_width(200) == 26);
  }
}
