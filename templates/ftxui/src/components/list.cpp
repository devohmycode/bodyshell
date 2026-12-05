#include "components/list.hpp"

#include <utility>

#include "components/keys.hpp"
#include "elements.hpp"
#include "text.hpp"

namespace app::components {

SelectList::SelectList(const Theme& theme, std::function<void(int)> on_pick)
    : theme_(theme), on_pick_(std::move(on_pick)) {
  ftxui::MenuOption option;
  option.entries = &items;
  option.selected = &selected;
  option.entries_option.transform = [this](const ftxui::EntryState& state) {
    const Symbols& sym = *theme_.sym;
    const std::string mark = state.active ? std::string(sym.pointer) + " " : "  ";
    const int inside = width - 2;
    const std::string row = text::pad(text::truncate(mark + state.label, inside, sym.ellipsis), inside);
    return styled(row, state.active ? theme_.selected(Focused()) : theme_.text());
  };
  menu_ = ftxui::Menu(std::move(option));
  Add(menu_);
}

ftxui::Element SelectList::OnRender() {
  return boxed(menu_->Render(), *theme_.sym,
               {.border = theme_.border(Focused()), .title = title, .title_style = theme_.bold()}) |
         fixed_width(width);
}

bool SelectList::OnEvent(ftxui::Event event) {
  if (event.is_mouse()) {
    const bool used = menu_->OnEvent(event);
    if (used && keys::click(event)) {
      on_pick_(selected);
    }
    return used;
  }
  if (keys::press(event)) {
    on_pick_(selected);
    return true;
  }
  // The list keeps the keys that move in it, also on its first and last rows.
  const bool moves = keys::up(event) || keys::down(event) || event == ftxui::Event::Home ||
                     event == ftxui::Event::End || event == ftxui::Event::PageUp ||
                     event == ftxui::Event::PageDown;
  if (!moves) {
    return false;
  }
  menu_->OnEvent(std::move(event));
  return true;
}

}  // namespace app::components
