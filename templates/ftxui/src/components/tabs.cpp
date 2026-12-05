#include "components/tabs.hpp"

#include <utility>

#include "components/keys.hpp"
#include "elements.hpp"

namespace app::components {

TabBar::TabBar(const Theme& theme) : theme_(theme) {
  ftxui::MenuOption option;
  option.entries = &titles;
  option.selected = &selected;
  option.direction = ftxui::Direction::Right;
  option.elements_infix = [this] { return styled(theme_.sym->divider, theme_.muted()); };
  option.entries_option.transform = [this](const ftxui::EntryState& state) {
    const Style style = !state.active ? theme_.muted()
                        : Focused()   ? theme_.selected(true)
                                      : theme_.accent().with_bold();
    return styled(" " + state.label + " ", style);
  };
  menu_ = ftxui::Menu(std::move(option));
  Add(menu_);
}

bool TabBar::OnEvent(ftxui::Event event) {
  const int count = static_cast<int>(titles.size());
  if (count == 0) {
    return false;
  }
  if (event.is_mouse()) {
    return menu_->OnEvent(event);
  }
  if (keys::left(event)) {
    selected = (selected + count - 1) % count;
  } else if (keys::right(event)) {
    selected = (selected + 1) % count;
  } else {
    return false;
  }
  return true;
}

}  // namespace app::components
