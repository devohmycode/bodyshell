// A checkbox, `[✓] Send me a weekly summary` (`[x]` in ASCII): Enter or Space ticks and unticks it, and so does
// a click. It is FTXUI's Checkbox, drawn in the theme.
#pragma once

#include <string>

#include <ftxui/component/component.hpp>
#include <ftxui/component/component_base.hpp>

#include "theme/theme.hpp"

namespace app::components {

class Checkbox : public ftxui::ComponentBase {
 public:
  explicit Checkbox(const Theme& theme);

  /// What the box says: the page sets it, and sets it again when the language changes.
  std::string label;
  bool checked = false;

 private:
  const Theme& theme_;
};

}  // namespace app::components
