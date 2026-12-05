// What the Agent page's components draw with. Each component turns the state it is given into rows of text in the
// theme's styles (`Rows`), which the conversation scrolls by the row and `element` turns into FTXUI elements; a row
// remembers the block that folds it heads and where an approval's choices are, for the keys and the mouse. No
// component calls a model.
#pragma once

#include <cstdint>
#include <optional>
#include <string>
#include <string_view>
#include <vector>

#include <ftxui/dom/elements.hpp>

#include "agent/events.hpp"
#include "i18n/i18n.hpp"
#include "theme/theme.hpp"

namespace app::agent {

/// A piece of a row in one style.
struct Span {
  std::string text;
  Style style = {};
  bool operator==(const Span&) const = default;
};

/// Where an approval's choice is on its row: its first column, the column after its last, and its number.
struct Choice {
  int first = 0;
  int end = 0;
  int index = 0;
  bool operator==(const Choice&) const = default;
};

/// One row of the conversation as drawn.
struct Row {
  std::vector<Span> spans;
  /// The block that folds which this row is the head of, by its number in the conversation.
  std::optional<int> fold = std::nullopt;
  /// The approval's choices on this row.
  std::vector<Choice> choices = {};

  /// Its width in columns.
  [[nodiscard]] int width() const;
  /// Its text, without the styles.
  [[nodiscard]] std::string text() const;
};

using Rows = std::vector<Row>;

/// What the components draw with: the theme, the interface's language, the conversation's width, the page's
/// clock (for the times that run), the foldable block that has the focus and the approval's focused choice.
struct Ctx {
  const Theme& t;
  i18n::Lang lang = i18n::Lang::En;
  int width = 80;
  Time now{0};
  std::optional<int> selected = std::nullopt;
  std::optional<int> choice = std::nullopt;
};

/// `columns` columns of space.
[[nodiscard]] Span gap(int columns);

/// A style laid over another: what `top` sets wins.
[[nodiscard]] Style over(const Style& base, const Style& top);

/// Pieces of a row that cannot wrap, cut at `room` columns: the piece that does not fit ends with an ellipsis and
/// the ones after it are dropped.
[[nodiscard]] std::vector<Span> fit(const std::vector<Span>& pieces, int room, const Theme& t);

/// A row drawn as the focused block: in the selected style from column `from` to the edge of `width`.
[[nodiscard]] Row selected(Row row, int from, int width, const Theme& t);

/// A number given in tenths, with one decimal and the decimal separator of the language: `0.2`, `0,2`.
[[nodiscard]] std::string tenths(std::int64_t value, i18n::Lang lang);

/// A duration in seconds with one decimal: `0.2 s` (`0,2 s` in French).
[[nodiscard]] std::string seconds(Time time, i18n::Lang lang);

/// A count of tokens, short: `950`, `12.4k`, `200k`, `1.5M`.
[[nodiscard]] std::string tokens(std::uint64_t count, i18n::Lang lang);

/// The lines of a text: cut at each `\n`, with no empty line for a `\n` at its very end.
[[nodiscard]] std::vector<std::string> lines_of(std::string_view text);

/// A row, and rows one under the other, as FTXUI elements.
[[nodiscard]] ftxui::Element element(const Row& row);
[[nodiscard]] ftxui::Element element(const Rows& rows);

}  // namespace app::agent
