// A button, `[ Restore the defaults ]`: Enter or Space presses it, and so does a click. It is FTXUI's Button,
// drawn in the theme.
#pragma once

#include <functional>
#include <string>

#include <ftxui/component/component.hpp>
#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>

#include "theme/theme.hpp"

namespace app::components {

class Button : public ftxui::ComponentBase {
 public:
  /// A button that calls `on_press`; `theme` is the theme of the moment, which outlives the button.
  Button(const Theme& theme, std::function<void()> on_press);

  /// What the button says: the page sets it, and sets it again when the language changes.
  std::string label;

  /// The columns the button takes.
  [[nodiscard]] int width() const;

 private:
  bool OnEvent(ftxui::Event event) override;

  const Theme& theme_;
  ftxui::Component button_;
};

}  // namespace app::components
