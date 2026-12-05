// A dropdown list, `[ English              ▾ ]`: ← → choose the value before or after, Enter or Space opens the
// list under the box, where ↑ ↓ move, Enter chooses and Esc closes. A click on the box opens or closes the
// list, a click on a value chooses it. The open list is FTXUI's Menu, drawn in the theme; it closes by itself
// when the focus leaves.
#pragma once

#include <functional>
#include <string>
#include <vector>

#include <ftxui/component/component.hpp>
#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>
#include <ftxui/screen/box.hpp>

#include "theme/theme.hpp"

namespace app::components {

class Select : public ftxui::ComponentBase {
 public:
  /// A list that calls `on_choose` with the value chosen.
  Select(const Theme& theme, std::function<void(int)> on_choose);

  /// The values, as the list shows them: the page sets them, and sets them again when the language changes.
  std::vector<std::string> options;
  /// The value the box shows: the page sets it from what it stands for.
  int selected = 0;
  /// The columns the box takes.
  int width = 26;

  /// Whether the list of values is open under the box.
  [[nodiscard]] bool open() const { return open_; }
  void close() { open_ = false; }

 private:
  ftxui::Element OnRender() override;
  bool OnEvent(ftxui::Event event) override;
  bool Focusable() const override { return true; }
  void toggle();

  const Theme& theme_;
  std::function<void(int)> on_choose_;
  bool open_ = false;
  /// The value under the pointer while the list is open.
  int cursor_ = 0;
  ftxui::Component menu_;
  /// Where the box was last drawn (for the mouse).
  ftxui::Box box_;
};

}  // namespace app::components
