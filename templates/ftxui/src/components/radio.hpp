// Radio buttons on one row, `( ) System   (•) Dark   ( ) Light`: ← → choose the option before or after, Enter
// and Space the next one, a click the option under it. It is FTXUI's Menu, laid out in a row and drawn in the
// theme.
#pragma once

#include <functional>
#include <string>
#include <vector>

#include <ftxui/component/component.hpp>
#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>

#include "theme/theme.hpp"

namespace app::components {

class RadioRow : public ftxui::ComponentBase {
 public:
  /// A row of options that calls `on_change` with the option chosen.
  RadioRow(const Theme& theme, std::function<void(int)> on_change);

  /// The options, as the row shows them: the page sets them, and sets them again when the language changes.
  std::vector<std::string> options;
  /// The option chosen: the page sets it from what it stands for.
  int selected = 0;
  /// The columns between two options.
  int gap = 3;

  /// The columns the row takes.
  [[nodiscard]] int width() const;

 private:
  bool OnEvent(ftxui::Event event) override;
  void choose(int option);

  const Theme& theme_;
  std::function<void(int)> on_change_;
  ftxui::Component menu_;
};

}  // namespace app::components
