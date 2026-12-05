// The palette, its fallbacks for each colour depth, the styles and the drawing characters.

#include <doctest/doctest.h>

#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <string>
#include <string_view>

#include <ftxui/dom/elements.hpp>
#include <ftxui/screen/color.hpp>

#include "support.hpp"
#include "theme/symbols.hpp"
#include "theme/theme.hpp"

namespace {

using app::ColorDepth;
using app::Palette;
using app::Rgb;
using app::Style;
using app::Theme;

/// The colours of a theme by name, as `truecolor()` orders them.
enum Name { background, surface, text, text_muted, accent, success, warning, danger, border };

double luminance(Rgb color) {
  const auto linear = [](std::uint8_t channel) {
    const double value = channel / 255.0;
    return value <= 0.04045 ? value / 12.92 : std::pow((value + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linear(color.r) + 0.7152 * linear(color.g) + 0.0722 * linear(color.b);
}

/// The WCAG contrast of two colours.
double contrast(Rgb a, Rgb b) {
  const double la = luminance(a);
  const double lb = luminance(b);
  return (std::max(la, lb) + 0.05) / (std::min(la, lb) + 0.05);
}

ftxui::Color rgb(Rgb color) {
  return ftxui::Color::RGB(color.r, color.g, color.b);
}

/// Every string of a set of symbols.
std::array<std::string_view, 24> strings_of(const app::Symbols& sym) {
  return {sym.border.top_left, sym.border.top_right, sym.border.bottom_left, sym.border.bottom_right,
          sym.border.horizontal, sym.border.vertical, sym.rule, sym.pointer, sym.radio_on, sym.radio_off,
          sym.check_on, sym.check_off, sym.ellipsis, sym.dropdown, sym.chevron, sym.dot, sym.times, sym.divider,
          sym.bar_full, sym.bar_empty, sym.thumb, sym.up_down, sym.left_right, ""};
}

}  // namespace

TEST_SUITE("theme") {
  TEST_CASE("every text stays readable on what it stands on") {
    struct Pair {
      const char* what;
      Name ink;
      Name ground;
    };
    const std::array pairs{
        Pair{"text on background", text, background},
        Pair{"text on surface", text, surface},
        Pair{"text-muted on background", text_muted, background},
        Pair{"text-muted on surface", text_muted, surface},
        Pair{"accent on background", accent, background},
        Pair{"accent on surface", accent, surface},
        Pair{"success on background", success, background},
        Pair{"warning on background", warning, background},
        Pair{"danger on background", danger, background},
        Pair{"background on accent", background, accent},
    };
    for (const bool dark : {false, true}) {
      const auto colors = app::truecolor(dark);
      for (const Pair& pair : pairs) {
        const double ratio = contrast(colors[pair.ink], colors[pair.ground]);
        CHECK_MESSAGE(ratio >= 4.5, (dark ? "dark: " : "light: ") << pair.what << " is " << ratio << ":1, below 4.5:1");
      }
    }
  }

  TEST_CASE("each depth gets its own colours") {
    const auto dark = app::truecolor(true);
    const Palette truecolor = Palette::of(true, ColorDepth::TrueColor);
    CHECK(truecolor.accent == rgb(dark[accent]));
    CHECK(truecolor.accent == ftxui::Color::RGB(0x79, 0xB4, 0xCF));
    CHECK(Palette::of(false, ColorDepth::TrueColor).background == ftxui::Color::RGB(0xF4, 0xF5, 0xF7));

    const Palette light_256 = Palette::of(false, ColorDepth::Ansi256);
    CHECK(light_256.accent == ftxui::Color(static_cast<ftxui::Color::Palette256>(24)));
    const Palette dark_256 = Palette::of(true, ColorDepth::Ansi256);
    CHECK(dark_256.background == ftxui::Color(static_cast<ftxui::Color::Palette256>(234)));
    CHECK(dark_256.border == ftxui::Color(static_cast<ftxui::Color::Palette256>(238)));

    // 16 colours: the terminal's own background and text, named colours for the rest
    const Palette sixteen = Palette::of(false, ColorDepth::Ansi16);
    CHECK(sixteen.background == ftxui::Color(ftxui::Color::Default));
    CHECK(sixteen.text == ftxui::Color(ftxui::Color::Default));
    CHECK(sixteen.text_muted == ftxui::Color(ftxui::Color::GrayDark));
    CHECK(sixteen.accent == ftxui::Color(ftxui::Color::Cyan));
    CHECK(sixteen.success == ftxui::Color(ftxui::Color::Green));
    CHECK(sixteen.warning == ftxui::Color(ftxui::Color::Yellow));
    CHECK(sixteen.danger == ftxui::Color(ftxui::Color::Red));
    CHECK(sixteen.border == ftxui::Color(ftxui::Color::GrayDark));

    const Palette none = Palette::of(true, ColorDepth::NoColor);
    CHECK(none.accent == ftxui::Color(ftxui::Color::Default));
    CHECK(none.danger == ftxui::Color(ftxui::Color::Default));
  }

  TEST_CASE("the styles follow the roles of the palette") {
    const Theme t(true, ColorDepth::TrueColor, false);
    CHECK(t.base() == Style{.fg = t.p.text, .bg = t.p.background});
    CHECK(t.muted() == Style{.fg = t.p.text_muted});
    CHECK(t.selected(true) == Style{.fg = t.p.background, .bg = t.p.accent});
    CHECK(t.selected(false) == Style{.fg = t.p.text, .bg = t.p.surface});
    CHECK(t.border(true) == Style{.fg = t.p.accent});
    CHECK(t.border(false) == Style{.fg = t.p.border});
    CHECK(t.focus() == Style{.fg = t.p.accent, .bold = true});
    CHECK(t.sym == &app::kUnicode);
    CHECK(Theme(true, ColorDepth::TrueColor, true).sym == &app::kAscii);
  }

  TEST_CASE("without colours, emphasis uses bold, underline and reverse video") {
    const Theme none(true, ColorDepth::NoColor, false);
    CHECK(none.selected(true) == Style{.inverted = true});
    CHECK(none.focus() == Style{.bold = true, .underlined = true});
    CHECK(none.accent() == Style{.bold = true});
    CHECK(none.border(true) == Style{.bold = true});
    // in 16 colours too, the selected row is in reverse video
    const Theme sixteen(true, ColorDepth::Ansi16, false);
    CHECK(sixteen.selected(true) == Style{.inverted = true});
    CHECK(sixteen.selected(false) == Style{.bold = true});
  }

  TEST_CASE("a style draws the cells of its element") {
    const Theme t(true, ColorDepth::TrueColor, false);
    const ftxui::Screen screen = test::render(ftxui::hbox({ftxui::text("ab") | t.selected(true), ftxui::text("cd")}), 6, 1);
    CHECK(test::rows(screen)[0] == "abcd  ");
    CHECK(screen.CellAt(1, 0).foreground_color == t.p.background);
    CHECK(screen.CellAt(1, 0).background_color == t.p.accent);
    CHECK(screen.CellAt(2, 0).background_color == ftxui::Color(ftxui::Color::Default));
    const ftxui::Screen bold = test::render(ftxui::text("ab") | t.focus(), 2, 1);
    CHECK(bold.CellAt(0, 0).bold);
  }

  TEST_CASE("the ASCII set holds only ASCII, and both sets have every symbol") {
    for (const std::string_view symbol : strings_of(app::kAscii)) {
      for (const char c : symbol) {
        CHECK_MESSAGE(static_cast<unsigned char>(c) < 0x80, std::string(symbol) << " is not ASCII");
      }
    }
    const auto unicode = strings_of(app::kUnicode);
    const auto ascii = strings_of(app::kAscii);
    for (std::size_t i = 0; i + 1 < unicode.size(); ++i) {
      CHECK_FALSE(unicode[i].empty());
      CHECK_FALSE(ascii[i].empty());
    }
  }

  TEST_CASE("the spinner's frames are those of FTXUI's sets") {
    CHECK(test::drawn(ftxui::spinner(app::kUnicode.spinner, 0), 1, 1)[0] == "⠋");
    CHECK(test::drawn(ftxui::spinner(app::kUnicode.spinner, 2), 1, 1)[0] == "⠹");
    CHECK(test::drawn(ftxui::spinner(app::kUnicode.spinner, 10), 1, 1)[0] == "⠋");
    CHECK(test::drawn(ftxui::spinner(app::kAscii.spinner, 0), 1, 1)[0] == "|");
    CHECK(test::drawn(ftxui::spinner(app::kAscii.spinner, 1), 1, 1)[0] == "/");
    CHECK(test::drawn(ftxui::spinner(app::kAscii.spinner, 3), 1, 1)[0] == "\\");
  }
}
