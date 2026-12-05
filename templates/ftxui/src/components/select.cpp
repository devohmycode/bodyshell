#include "components/select.hpp"

#include <algorithm>
#include <utility>

#include "components/keys.hpp"
#include "elements.hpp"
#include "text.hpp"

namespace app::components {

Select::Select(const Theme& theme, std::function<void(int)> on_choose)
    : theme_(theme), on_choose_(std::move(on_choose)) {
  ftxui::MenuOption option;
  option.entries = &options;
  option.selected = &cursor_;
  option.entries_option.transform = [this](const ftxui::EntryState& state) {
    const Symbols& sym = *theme_.sym;
    const std::string mark(state.active ? sym.pointer : " ");
    const std::string value = text::truncate(state.label, width - 6, sym.ellipsis);
    return styled(text::pad("  " + mark + " " + value, width), state.active ? theme_.selected(true) : theme_.surface());
  };
  menu_ = ftxui::Menu(std::move(option));
  Add(menu_);
}

void Select::toggle() {
  open_ = !open_;
  cursor_ = selected;
}

ftxui::Element Select::OnRender() {
  const bool focused = Focused();
  if (!focused) {
    open_ = false;  // the focus left: the list closes behind it
  }
  const Symbols& sym = *theme_.sym;
  const int inside = width - 6;
  const bool known = selected >= 0 && selected < static_cast<int>(options.size());
  const std::string shown = known ? options[static_cast<std::size_t>(selected)] : std::string();
  const std::string line =
      "[ " + text::pad(text::truncate(shown, inside, sym.ellipsis), inside) + " " + std::string(sym.dropdown) + " ]";
  ftxui::Element box = styled(line, focused ? theme_.focus() : theme_.text()) | ftxui::reflect(box_);
  if (!open_) {
    return box;
  }
  return ftxui::vbox({std::move(box), menu_->Render()});
}

bool Select::OnEvent(ftxui::Event event) {
  const int count = static_cast<int>(options.size());
  if (count == 0) {
    return false;
  }
  if (event.is_mouse()) {
    if (!keys::click(event)) {
      return false;
    }
    if (box_.Contain(event.mouse().x, event.mouse().y)) {
      toggle();
      return true;
    }
    if (open_ && menu_->OnEvent(event)) {
      open_ = false;
      on_choose_(cursor_);
      return true;
    }
    return false;
  }
  if (!open_) {
    if (keys::left(event)) {
      on_choose_(std::max(0, selected - 1));
    } else if (keys::right(event)) {
      on_choose_(std::min(count - 1, selected + 1));
    } else if (keys::press(event)) {
      toggle();
    } else {
      return false;
    }
    return true;
  }
  if (keys::up(event)) {
    cursor_ = std::max(0, cursor_ - 1);
  } else if (keys::down(event)) {
    cursor_ = std::min(count - 1, cursor_ + 1);
  } else if (keys::press(event)) {
    open_ = false;
    on_choose_(cursor_);
  } else if (event == ftxui::Event::Escape) {
    open_ = false;
  } else if (!keys::left(event) && !keys::right(event)) {
    return false;  // ← → do nothing while the list is open
  }
  return true;
}

}  // namespace app::components
