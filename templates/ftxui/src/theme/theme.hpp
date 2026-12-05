// The palette and the styles drawn with it.
//
// Nine colours, named as in every terminal template of create-bodyshell, each in a light and a dark theme, with
// its 256-colour and 16-colour fallback. src/theme/light.json and src/theme/dark.json hold the truecolor and the
// 256-colour values (docs/tokens.md lists them with the pairs that must stay readable; cmake/Palette.cmake brings
// them into the build); `Theme` picks the palette for the terminal's colour depth and turns it into styles. With
// `NO_COLOR` every colour is off and emphasis uses bold, underline and reverse video.
#pragma once

#include <array>
#include <cstdint>
#include <optional>

#include <ftxui/dom/elements.hpp>
#include <ftxui/screen/cell.hpp>
#include <ftxui/screen/color.hpp>

#include "theme/symbols.hpp"

namespace app {

/// How many colours the terminal shows (see `terminal::Env`).
enum class ColorDepth {
  /// 24-bit colours: `COLORTERM` is `truecolor` or `24bit`, or `WT_SESSION` is set.
  TrueColor,
  /// The 256 colours of xterm: `TERM` holds `256`.
  Ansi256,
  /// The 16 colours of the terminal, which keeps its own background and text.
  Ansi16,
  /// `NO_COLOR` is set: no colour at all.
  NoColor,
};

/// Tells FTXUI the colour depth. FTXUI converts a colour to what it believes the terminal shows when the colour
/// is built, and works that out again each time the app takes the terminal: `Theme` calls this first.
void apply_depth(ColorDepth depth);

/// How something is drawn: its colours and its emphasis. A colour left unset keeps the one already there.
/// `ftxui::text("Home") | theme.accent()` draws an element in a style.
struct Style {
  std::optional<ftxui::Color> fg = std::nullopt;
  std::optional<ftxui::Color> bg = std::nullopt;
  bool bold = false;
  bool underlined = false;
  bool inverted = false;

  /// This style, in bold.
  [[nodiscard]] Style with_bold() const;

  /// Draws a cell of the screen in this style.
  void paint(ftxui::Cell& cell) const;

  bool operator==(const Style&) const = default;
};

/// An element drawn in a style.
ftxui::Element operator|(ftxui::Element element, const Style& style);

/// The nine colours of a theme.
struct Palette {
  /// The app's background.
  ftxui::Color background;
  /// Cards, dialogs, the selected row of an inactive list.
  ftxui::Color surface;
  /// Text.
  ftxui::Color text;
  /// Hints, the status bar, inactive tabs.
  ftxui::Color text_muted;
  /// The current page, focus, selection, links.
  ftxui::Color accent;
  /// Done, valid.
  ftxui::Color success;
  /// Needs a look.
  ftxui::Color warning;
  /// Errors, deleting.
  ftxui::Color danger;
  /// Borders and rules.
  ftxui::Color border;

  /// The palette of a theme for a colour depth: the truecolor values, their nearest of the 256 colours, the
  /// terminal's own background and text with named colours in 16 colours, or no colour at all.
  [[nodiscard]] static Palette of(bool dark, ColorDepth depth);
};

/// A colour in truecolor.
struct Rgb {
  std::uint8_t r;
  std::uint8_t g;
  std::uint8_t b;
};

/// The truecolor values of a theme as its JSON file gives them, in the order of `Palette`'s fields.
[[nodiscard]] std::array<Rgb, 9> truecolor(bool dark);

/// The palette of the moment, its symbols, and the styles every part of the interface draws with.
struct Theme {
  Theme(bool dark, ColorDepth depth, bool ascii);

  Palette p;
  ColorDepth depth;
  /// The drawing characters: `kUnicode` or `kAscii`.
  const Symbols* sym;

  /// Text on the app's background: what the whole screen is filled with.
  [[nodiscard]] Style base() const;
  [[nodiscard]] Style text() const;
  /// Titles and the app's name.
  [[nodiscard]] Style bold() const;
  /// Hints, the status bar's words, inactive tabs.
  [[nodiscard]] Style muted() const;
  /// The current page, links; bold without colours.
  [[nodiscard]] Style accent() const;
  [[nodiscard]] Style success() const;
  [[nodiscard]] Style warning() const;
  [[nodiscard]] Style danger() const;
  /// Borders and rules; the accent when what they surround has the focus.
  [[nodiscard]] Style border(bool focused) const;
  /// Cards and dialogs.
  [[nodiscard]] Style surface() const;
  /// The selected row of a list: `background` on `accent` when the list has the focus, `surface` when it has
  /// not. In 16 colours and without colours, the focused row is in reverse video.
  [[nodiscard]] Style selected(bool focused) const;
  /// The label of the control that has the focus: accent and bold; bold and underlined without colours.
  [[nodiscard]] Style focus() const;

 private:
  /// Whether the theme's own background and surface are drawn (truecolor and 256 colours).
  [[nodiscard]] bool rich() const;
  [[nodiscard]] bool no_color() const;
  [[nodiscard]] Style colored(ftxui::Color color) const;
};

}  // namespace app
