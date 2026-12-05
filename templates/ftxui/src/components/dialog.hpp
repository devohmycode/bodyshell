// A confirmation dialog, which the shell shows in the middle of the screen: ← → or Tab choose a button, Enter
// or Space presses it, Esc cancels, a click presses the button under it. A dialog that deletes something starts
// on "Cancel". Its two buttons are FTXUI's Button in one of FTXUI's containers, in a box and in the theme.
#pragma once

#include <functional>
#include <string>

#include <ftxui/component/component.hpp>
#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>

#include "theme/theme.hpp"

namespace app::components {

class Dialog : public ftxui::ComponentBase {
 public:
  /// What a dialog says, already in the language of the interface.
  struct Texts {
    std::string title;
    std::string message;
    std::string confirm;
    std::string cancel;
  };

  /// A dialog that calls `on_answer` once, with whether its confirmation was pressed. `danger` says that the
  /// confirmation deletes or loses something: it is drawn in the danger colour, and not chosen at first.
  Dialog(const Theme& theme, Texts texts, bool danger, std::function<void(bool confirmed)> on_answer);

  /// The columns the dialog takes: the shell sets it from the screen's width.
  int width = 56;

 private:
  ftxui::Element OnRender() override;
  bool OnEvent(ftxui::Event event) override;
  ftxui::Component button(int index);

  const Theme& theme_;
  Texts texts_;
  bool danger_;
  std::function<void(bool)> on_answer_;
  /// The button chosen: 0 for the confirmation, 1 for "Cancel".
  int selected_;
  ftxui::Component confirm_;
  ftxui::Component cancel_;
  ftxui::Component buttons_;
};

}  // namespace app::components
