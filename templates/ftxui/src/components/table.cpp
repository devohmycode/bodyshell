#include "components/table.hpp"

#include <algorithm>
#include <cstddef>
#include <string_view>
#include <utility>

#include <ftxui/dom/elements.hpp>
#include <ftxui/dom/table.hpp>

#include "components/keys.hpp"
#include "elements.hpp"

namespace app::components {

namespace {

/// A style as FTXUI's Table takes it.
ftxui::Decorator in(const Style& style) {
  return [style](ftxui::Element element) { return in_style(std::move(element), style); };
}

}  // namespace

DataTable::DataTable(const Theme& theme) : theme_(theme) {}

ftxui::Element DataTable::OnRender() {
  const bool focused = Focused();
  const Symbols& sym = *theme_.sym;
  const BoxStyle box{.border = theme_.border(focused), .title = title, .title_style = theme_.bold()};
  if (header.empty()) {
    return boxed(ftxui::emptyElement(), sym, box) | fixed_width(width);
  }
  selected = std::clamp(selected, 0, std::max(0, static_cast<int>(rows.size()) - 1));
  row_boxes_.resize(rows.size());

  // A row's cells: the mark of the selected row before the first one, two blank columns between two cells.
  const auto cells_of = [&](const std::vector<std::string>& row, std::string_view mark) {
    std::vector<ftxui::Element> cells;
    for (std::size_t column = 0; column < header.size(); ++column) {
      std::string cell = column == 0 ? std::string(mark) : std::string();
      if (column < row.size()) {
        cell += row[column];
      }
      if (column + 1 < header.size()) {
        cell += "  ";
      }
      cells.push_back(ftxui::text(cell));
    }
    return cells;
  };

  const std::string pointer = std::string(sym.pointer) + " ";
  std::vector<std::vector<ftxui::Element>> cells;
  cells.push_back(cells_of(header, "  "));
  for (std::size_t i = 0; i < rows.size(); ++i) {
    auto row = cells_of(rows[i], static_cast<int>(i) == selected ? std::string_view(pointer) : "  ");
    row.front() = std::move(row.front()) | ftxui::reflect(row_boxes_[i]);
    cells.push_back(std::move(row));
  }

  ftxui::Table table(std::move(cells));
  table.SelectColumn(0).DecorateCells(ftxui::xflex_grow);
  table.SelectRow(0).Decorate(in(theme_.bold()));
  for (int i = 0; i < static_cast<int>(rows.size()); ++i) {
    table.SelectRow(i + 1).Decorate(in(i == selected ? theme_.selected(focused) : theme_.text()));
  }
  return boxed(table.Render(), sym, box) | fixed_width(width);
}

bool DataTable::OnEvent(ftxui::Event event) {
  const int last = static_cast<int>(rows.size()) - 1;
  if (last < 0) {
    return false;
  }
  if (event.is_mouse()) {
    if (!keys::click(event)) {
      return false;
    }
    for (std::size_t i = 0; i < row_boxes_.size(); ++i) {
      // the first cell says where the row is (nowhere when it is scrolled out of view); the row goes across the box
      const ftxui::Box& first = row_boxes_[i];
      const int x = event.mouse().x;
      if (!first.IsEmpty() && event.mouse().y == first.y_min && x >= first.x_min && x < first.x_min + width - 2) {
        selected = static_cast<int>(i);
        return true;
      }
    }
    return false;
  }
  if (keys::up(event)) {
    selected = std::max(0, selected - 1);
  } else if (keys::down(event)) {
    selected = std::min(last, selected + 1);
  } else if (event == ftxui::Event::Home) {
    selected = 0;
  } else if (event == ftxui::Event::End) {
    selected = last;
  } else {
    return false;
  }
  return true;
}

}  // namespace app::components
