// The composer: the field where a message is written, after its prompt mark `>`, with a placeholder while it is
// empty. One row, growing to five as lines are added (Ctrl+O, or Alt+Enter where the terminal reports it); ↑ in an
// empty composer brings back the last message sent. While the agent answers, the page gives it a notice to show
// instead (`Waiting for your answer…`). Its cursor is drawn in reverse video, not the terminal's own.
#pragma once

#include <optional>
#include <string>
#include <string_view>
#include <vector>

#include <ftxui/component/event.hpp>
#include <ftxui/dom/elements.hpp>

#include "theme/theme.hpp"

namespace app::agent {

class Composer {
 public:
  /// The most rows the composer grows to.
  static constexpr int kMaxRows = 5;

  /// What is written.
  std::string text;

  /// Edits the text: letters, Backspace, Delete, ← →, Home, End. Returns whether the key was one of the field's.
  bool handle(const ftxui::Event& event);
  /// Adds a line at the cursor.
  void new_line();
  [[nodiscard]] bool empty() const { return text.empty(); }
  /// The message to send: the text, which the composer forgets and keeps for ↑.
  std::string take();
  /// ↑ in an empty composer: the last message sent comes back.
  void recall();

  /// The rows it takes in an area `width` columns wide: one, growing to five.
  [[nodiscard]] int height(int width) const;
  /// The field, `lines` rows of an area `width` columns wide. `notice` stands in its place while it takes no text;
  /// `placeholder` shows while it is empty.
  [[nodiscard]] ftxui::Element element(const Theme& t, int width, int lines, bool focused,
                                       const std::optional<std::string>& notice, std::string_view placeholder) const;

 private:
  /// The text cut into rows `room` columns wide, and the row and the column of the cursor.
  struct Layout {
    std::vector<std::string> rows;
    int row = 0;
    int column = 0;
  };
  [[nodiscard]] Layout layout(int room) const;
  void insert(std::string_view glyphs);

  /// The cursor, in characters from the start.
  int cursor_ = 0;
  /// The last message sent, for ↑.
  std::optional<std::string> last_;
};

}  // namespace app::agent
