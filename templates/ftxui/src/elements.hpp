// The elements this template adds to FTXUI's own: text in a style of the theme, a box drawn with the theme's
// border characters (FTXUI's borders come in Unicode only, and its `window` writes the title differently), and the
// area a page scrolls in, with its scroll bar.
#pragma once

#include <algorithm>
#include <optional>
#include <string>
#include <string_view>
#include <utility>

#include <ftxui/dom/elements.hpp>
#include <ftxui/screen/box.hpp>

#include "theme/theme.hpp"

namespace app {

/// An element drawn in a style: what `element | style` builds.
[[nodiscard]] ftxui::Element in_style(ftxui::Element element, const Style& style);

/// A text in a style.
[[nodiscard]] ftxui::Element styled(std::string_view text, const Style& style);

/// Exactly `columns` columns for an element, wherever it is laid out: `box | fixed_width(32)`. FTXUI's own
/// `size(WIDTH, EQUAL, n)` lets an element take up to two columns more when its container offers them.
[[nodiscard]] ftxui::Decorator fixed_width(int columns);

/// The blank columns and rows between a box and what it holds.
struct Padding {
  int left = 0;
  int right = 0;
  int top = 0;
  int bottom = 0;
};

/// How a box is drawn.
struct BoxStyle {
  /// The border's style.
  Style border = {};
  /// A title written on the top border, when not empty.
  std::string title = {};
  Style title_style = {};
  /// Draws a piece of border before the title: `┌─ Pages ──┐` rather than `┌ Pages ──┐`.
  bool title_rule = false;
  Padding padding = {};
  /// What the box is filled with before its content is drawn. A box that covers what is under it (a card, a
  /// dialog, a notification) has one; a box without one lets it show.
  std::optional<Style> fill = std::nullopt;
};

/// `child` in a box drawn with the border characters of `symbols`.
[[nodiscard]] ftxui::Element boxed(ftxui::Element child, const Symbols& symbols, BoxStyle style);

/// Where a page is scrolled to, and what the last draw found out about it.
struct Scroll {
  /// The first row of the page in view.
  int offset = 0;
  /// Brings `focus` into view at the next draw.
  bool follow = false;
  /// The first and the last row of what has the focus, when something in the page has it.
  std::optional<std::pair<int, int>> focus = std::nullopt;
  /// The height of the page and of the area, at the last draw.
  int content = 0;
  int viewport = 0;
  /// Where the area was last drawn (for the mouse).
  ftxui::Box box = {};

  /// The furthest the page scrolls.
  [[nodiscard]] int max() const { return std::max(0, content - viewport); }
  /// Scrolls by `rows` rows, down when positive.
  void by(int rows) { offset = std::clamp(offset + rows, 0, max()); }
};

/// The rows of `child` from `scroll.offset` on, in the area it is given: a page longer than the area scrolls.
/// `scroll` must outlive the element.
[[nodiscard]] ftxui::Element scrolled(ftxui::Element child, Scroll& scroll);

/// The scroll bar of a scrolled area, one column wide, drawn over the right border of its box (the rows between
/// the corners): nothing when the page fits in the area.
[[nodiscard]] ftxui::Element scroll_bar(const Scroll& scroll, const Symbols& symbols, const Style& style);

}  // namespace app
