// The conversation: the turns one under the other, a blank row between two, in a view that scrolls. The view follows
// the latest line while the reader is at the bottom; scrolling up lets go, a `↓ new` mark shows in its bottom right
// corner when something arrives, and End (or scrolling back to the bottom) follows again.
#pragma once

#include <optional>

#include <ftxui/dom/elements.hpp>

#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace app::agent::conversation {

/// Every row of the conversation.
[[nodiscard]] Rows rows(const Conversation& conversation, const Ctx& ctx);

/// Which rows are in view.
class View {
 public:
  /// The first row in view.
  int scroll = 0;
  /// Whether the view follows the latest line.
  bool follow = true;
  /// Whether something arrived below the view since it let go.
  bool unseen = false;

  /// Something arrived.
  void arrived();
  /// Back to the latest line, which the view follows again.
  void end();
  /// Moves the view by `rows`, up when negative: up lets go of the latest line, back at the bottom follows it.
  void scroll_by(int rows);
  /// Page Up and Page Down: a view's height less a row.
  void page(bool down);
  /// Brings a row into view (the focused block).
  void show(int row);

  /// The rows in view, in an area `height` rows tall, after bringing the row `reveal` into view, with the `↓ new`
  /// mark when something arrived below them.
  [[nodiscard]] ftxui::Element element(const Rows& rows, int height, const Ctx& ctx, std::optional<int> reveal);

 private:
  [[nodiscard]] int max() const;

  /// The rows in view and in all, at the last draw.
  int height_ = 1;
  int total_ = 0;
};

}  // namespace app::agent::conversation
