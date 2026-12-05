#include "components/text_field.hpp"

#include <utility>

#include "elements.hpp"

namespace app::components {

TextField::TextField(const Theme& theme, std::function<void()> on_submit)
    : theme_(theme), on_submit_(std::move(on_submit)) {
  ftxui::InputOption option;
  option.content = &value;
  option.placeholder = &placeholder;
  option.multiline = false;
  option.cursor_position = &cursor_;
  option.transform = [this](ftxui::InputState state) {
    return std::move(state.element) | (state.is_placeholder ? theme_.muted() : theme_.text());
  };
  input_ = ftxui::Input(std::move(option));
  Add(input_);
}

void TextField::clear() {
  value.clear();
  cursor_ = 0;
}

ftxui::Element TextField::OnRender() {
  return boxed(input_->Render(), *theme_.sym,
               {.border = theme_.border(Focused()), .title = title, .title_style = theme_.bold()}) |
         fixed_width(width);
}

bool TextField::OnEvent(ftxui::Event event) {
  if (event == ftxui::Event::Return) {
    on_submit_();
    return true;
  }
  // ↑ ↓ are not the field's: they move between the controls of the page.
  if (event == ftxui::Event::ArrowUp || event == ftxui::Event::ArrowDown) {
    return false;
  }
  return input_->OnEvent(std::move(event));
}

}  // namespace app::components
