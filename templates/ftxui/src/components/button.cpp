#include "components/button.hpp"

#include <utility>

#include "elements.hpp"
#include "text.hpp"

namespace app::components {

Button::Button(const Theme& theme, std::function<void()> on_press) : theme_(theme) {
  ftxui::ButtonOption option;
  option.label = &label;
  option.on_click = std::move(on_press);
  // The focus is the button's own: FTXUI also calls a button under the mouse focused.
  option.transform = [this](const ftxui::EntryState& state) {
    return styled("[ " + state.label + " ]", Focused() ? theme_.selected(true) : theme_.text());
  };
  button_ = ftxui::Button(std::move(option));
  Add(button_);
}

int Button::width() const {
  return text::width(label) + 4;
}

bool Button::OnEvent(ftxui::Event event) {
  if (event == ftxui::Event::Character(' ')) {
    return button_->OnEvent(ftxui::Event::Return);
  }
  return button_->OnEvent(std::move(event));
}

}  // namespace app::components
