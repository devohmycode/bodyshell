// A selectable list in a box: ↑ ↓ (k j), Home, End, Page Up and Page Down move the selected row, Enter or
// Space picks it, a click selects and picks the row under it. It is FTXUI's Menu, in a box and in the theme.
#pragma once

#include <functional>
#include <string>
#include <vector>

#include <ftxui/component/component.hpp>
#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>

#include "theme/theme.hpp"

namespace app::components {

class SelectList : public ftxui::ComponentBase {
 public:
  /// A list that calls `on_pick` with the row picked.
  SelectList(const Theme& theme, std::function<void(int)> on_pick);

  /// The title on the box and the rows: the page sets them, and sets them again when the language changes.
  std::string title;
  std::vector<std::string> items;
  /// The selected row.
  int selected = 0;
  /// The columns the box takes.
  int width = 32;

 private:
  ftxui::Element OnRender() override;
  bool OnEvent(ftxui::Event event) override;

  const Theme& theme_;
  std::function<void(int)> on_pick_;
  ftxui::Component menu_;
};

}  // namespace app::components
