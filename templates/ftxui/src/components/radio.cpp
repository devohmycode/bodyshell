#include "components/radio.hpp"

#include <algorithm>
#include <utility>

#include "components/keys.hpp"
#include "elements.hpp"
#include "text.hpp"

namespace app::components {

RadioRow::RadioRow(const Theme& theme, std::function<void(int)> on_change)
    : theme_(theme), on_change_(std::move(on_change)) {
  ftxui::MenuOption option;
  option.entries = &options;
  option.selected = &selected;
  option.direction = ftxui::Direction::Right;
  option.elements_infix = [this] { return ftxui::text(text::repeat(" ", gap)); };
  option.entries_option.transform = [this](const ftxui::EntryState& state) {
    const bool chosen = state.active;
    const Style style = !chosen ? theme_.text() : Focused() ? theme_.accent().with_bold() : theme_.accent();
    const std::string mark(chosen ? theme_.sym->radio_on : theme_.sym->radio_off);
    return styled(mark + " " + state.label, style);
  };
  menu_ = ftxui::Menu(std::move(option));
  Add(menu_);
}

int RadioRow::width() const {
  int columns = 0;
  for (const std::string& option : options) {
    columns += text::width(theme_.sym->radio_off) + 1 + text::width(option);
  }
  return columns + gap * std::max(0, static_cast<int>(options.size()) - 1);
}

void RadioRow::choose(int option) {
  if (option != selected) {
    selected = option;
    on_change_(option);
  }
}

bool RadioRow::OnEvent(ftxui::Event event) {
  const int count = static_cast<int>(options.size());
  if (count == 0) {
    return false;
  }
  if (event.is_mouse()) {
    const int before = selected;
    const bool used = menu_->OnEvent(event);
    if (selected != before) {
      on_change_(selected);
    }
    return used;
  }
  if (keys::left(event)) {
    choose(std::max(0, selected - 1));
  } else if (keys::right(event)) {
    choose(std::min(count - 1, selected + 1));
  } else if (keys::press(event)) {
    choose((selected + 1) % count);
  } else {
    return false;
  }
  return true;
}

}  // namespace app::components
