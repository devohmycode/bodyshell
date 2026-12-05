// A table in a box, with a header row: ↑ ↓ (k j), Home and End move the selected row, a click selects the row
// under it. Its columns are laid out by FTXUI's Table: each as wide as what it holds, the first one taking the
// room that is left.
#pragma once

#include <string>
#include <vector>

#include <ftxui/component/component_base.hpp>
#include <ftxui/component/event.hpp>
#include <ftxui/screen/box.hpp>

#include "theme/theme.hpp"

namespace app::components {

class DataTable : public ftxui::ComponentBase {
 public:
  explicit DataTable(const Theme& theme);

  /// The title on the box and the header row: the page sets them, and sets them again when the language changes.
  std::string title;
  std::vector<std::string> header;
  /// The rows, each with a cell per column.
  std::vector<std::vector<std::string>> rows;
  /// The selected row.
  int selected = 0;
  /// The columns the box takes.
  int width = 48;

 private:
  ftxui::Element OnRender() override;
  bool OnEvent(ftxui::Event event) override;
  bool Focusable() const override { return true; }

  const Theme& theme_;
  /// Where each row was last drawn (for the mouse).
  std::vector<ftxui::Box> row_boxes_;
};

}  // namespace app::components
