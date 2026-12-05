#include "theme/theme.hpp"

#include <cstddef>
#include <utility>

#include <ftxui/screen/terminal.hpp>

#include "elements.hpp"
#include "palette_data.hpp"

namespace app {

namespace {

using Data = std::array<palette_data::Entry, 9>;

constexpr Rgb rgb_of(const palette_data::Entry& entry) {
  return {static_cast<std::uint8_t>(entry.rgb >> 16), static_cast<std::uint8_t>(entry.rgb >> 8),
          static_cast<std::uint8_t>(entry.rgb)};
}

/// The colours of a theme, in truecolor or as their nearest of the 256 colours.
Palette from(const Data& data, bool in_truecolor) {
  const auto color = [&](std::size_t i) -> ftxui::Color {
    if (!in_truecolor) {
      return static_cast<ftxui::Color::Palette256>(data[i].ansi256);
    }
    const Rgb rgb = rgb_of(data[i]);
    return ftxui::Color::RGB(rgb.r, rgb.g, rgb.b);
  };
  return {color(0), color(1), color(2), color(3), color(4), color(5), color(6), color(7), color(8)};
}

/// Both themes in a 16-colour terminal: its own background and text, so that they always contrast.
Palette ansi16() {
  using C = ftxui::Color;
  return {C::Default, C::Default, C::Default, C::GrayDark, C::Cyan, C::Green, C::Yellow, C::Red, C::GrayDark};
}

/// No colour (`NO_COLOR`).
Palette none() {
  const ftxui::Color c = ftxui::Color::Default;
  return {c, c, c, c, c, c, c, c, c};
}

}  // namespace

void apply_depth(ColorDepth depth) {
  using Support = ftxui::Terminal::Color;
  switch (depth) {
    case ColorDepth::TrueColor:
      ftxui::Terminal::SetColorSupport(Support::TrueColor);
      return;
    case ColorDepth::Ansi256:
      ftxui::Terminal::SetColorSupport(Support::Palette256);
      return;
    case ColorDepth::Ansi16:
      ftxui::Terminal::SetColorSupport(Support::Palette16);
      return;
    case ColorDepth::NoColor:
      ftxui::Terminal::SetColorSupport(Support::Palette1);
      return;
  }
}

Style Style::with_bold() const {
  Style style = *this;
  style.bold = true;
  return style;
}

void Style::paint(ftxui::Cell& cell) const {
  if (fg) {
    cell.foreground_color = *fg;
  }
  if (bg) {
    cell.background_color = *bg;
  }
  if (bold) {
    cell.bold = true;
  }
  if (underlined) {
    cell.underlined = true;
  }
  if (inverted) {
    cell.inverted = true;
  }
}

ftxui::Element operator|(ftxui::Element element, const Style& style) {
  return in_style(std::move(element), style);
}

Palette Palette::of(bool dark, ColorDepth depth) {
  apply_depth(depth);
  const Data& data = dark ? palette_data::dark : palette_data::light;
  switch (depth) {
    case ColorDepth::TrueColor:
      return from(data, true);
    case ColorDepth::Ansi256:
      return from(data, false);
    case ColorDepth::Ansi16:
      return ansi16();
    case ColorDepth::NoColor:
      break;
  }
  return none();
}

std::array<Rgb, 9> truecolor(bool dark) {
  const Data& data = dark ? palette_data::dark : palette_data::light;
  std::array<Rgb, 9> out{};
  for (std::size_t i = 0; i < data.size(); ++i) {
    out[i] = rgb_of(data[i]);
  }
  return out;
}

Theme::Theme(bool dark, ColorDepth depth_, bool ascii)
    : p(Palette::of(dark, depth_)), depth(depth_), sym(ascii ? &kAscii : &kUnicode) {}

bool Theme::rich() const {
  return depth == ColorDepth::TrueColor || depth == ColorDepth::Ansi256;
}

bool Theme::no_color() const {
  return depth == ColorDepth::NoColor;
}

Style Theme::base() const {
  return {.fg = p.text, .bg = p.background};
}

Style Theme::text() const {
  return {.fg = p.text};
}

Style Theme::bold() const {
  return text().with_bold();
}

Style Theme::muted() const {
  return {.fg = p.text_muted};
}

Style Theme::accent() const {
  return colored(p.accent);
}

Style Theme::success() const {
  return colored(p.success);
}

Style Theme::warning() const {
  return colored(p.warning);
}

Style Theme::danger() const {
  return colored(p.danger);
}

Style Theme::colored(ftxui::Color color) const {
  if (no_color()) {
    return {.bold = true};
  }
  return {.fg = color};
}

Style Theme::border(bool focused) const {
  if (!focused) {
    return {.fg = p.border};
  }
  if (no_color()) {
    return {.bold = true};
  }
  return {.fg = p.accent};
}

Style Theme::surface() const {
  return {.fg = p.text, .bg = p.surface};
}

Style Theme::selected(bool focused) const {
  if (focused) {
    if (rich()) {
      return {.fg = p.background, .bg = p.accent};
    }
    return {.inverted = true};
  }
  if (rich()) {
    return {.fg = p.text, .bg = p.surface};
  }
  return {.bold = true};
}

Style Theme::focus() const {
  if (no_color()) {
    return {.bold = true, .underlined = true};
  }
  return {.fg = p.accent, .bold = true};
}

}  // namespace app
