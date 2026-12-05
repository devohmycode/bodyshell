// A one-line text field in a box: letters are typed in (q and ? too, while it has the focus), ← → Home End move
// the cursor, Backspace and Delete erase, Enter sends the text, a click puts the cursor where it lands. It is
// FTXUI's Input, in a box and in the theme; its cursor is the terminal's own.
#pragma once

#include <functional>
#include <string>

#include <ftxui/component/component.hpp>
#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>

#include "theme/theme.hpp"

namespace app::components {

class TextField : public ftxui::ComponentBase {
 public:
  /// A field that calls `on_submit` when Enter is pressed.
  TextField(const Theme& theme, std::function<void()> on_submit);

  /// What was typed.
  std::string value;
  /// The title on the box, and what an empty field shows: the page sets them, and sets them again when the
  /// language changes.
  std::string title;
  std::string placeholder;
  /// The columns the box takes.
  int width = 40;

  /// Empties the field.
  void clear();

 private:
  ftxui::Element OnRender() override;
  bool OnEvent(ftxui::Event event) override;

  const Theme& theme_;
  std::function<void()> on_submit_;
  /// The cursor, in bytes from the start of `value`.
  int cursor_ = 0;
  ftxui::Component input_;
};

}  // namespace app::components
