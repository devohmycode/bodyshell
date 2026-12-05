// A row of tabs, ` General │ Display │ Advanced `: ← → (h l) open the tab before or after, round; a click opens
// the tab under it. The open one stands out, the others are muted. It is FTXUI's Menu, laid out in a row and
// drawn in the theme.
#pragma once

#include <string>
#include <vector>

#include <ftxui/component/component.hpp>
#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>

#include "theme/theme.hpp"

namespace app::components {

class TabBar : public ftxui::ComponentBase {
 public:
  explicit TabBar(const Theme& theme);

  /// The tabs' titles: the page sets them, and sets them again when the language changes.
  std::vector<std::string> titles;
  /// The open tab.
  int selected = 0;

 private:
  bool OnEvent(ftxui::Event event) override;

  const Theme& theme_;
  ftxui::Component menu_;
};

}  // namespace app::components
