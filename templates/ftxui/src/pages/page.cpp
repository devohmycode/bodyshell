#include "pages/page.hpp"

#include <algorithm>
#include <cstddef>

#include "elements.hpp"
#include "shell.hpp"
#include "text.hpp"

namespace app {

// ---------------------------------------------------------------- Doc

void Doc::add(ftxui::Element item) {
  // the rows an item takes are those it asks for
  item->ComputeRequirement();
  height_ += item->requirement().min_y;
  items_.push_back(std::move(item));
}

void Doc::add(ftxui::Element item, int control) {
  const int first = height_;
  add(std::move(item));
  controls_.push_back({control, first, std::max(first, height_ - 1)});
}

void Doc::blank() {
  add(ftxui::text(""));
}

std::optional<std::pair<int, int>> Doc::rows(int control) const {
  for (const Rows& rows : controls_) {
    if (rows.control == control) {
      return std::pair{rows.first, rows.last};
    }
  }
  return std::nullopt;
}

ftxui::Element Doc::element() && {
  return ftxui::vbox(std::move(items_));
}

// ---------------------------------------------------------------- Page

Page::Page(Shell& shell, PageId id) : shell_(shell), id_(id) {}

bool Page::focused(int index) const {
  return shell_.focus() == Focus::Content && &shell_.page() == this && control == index;
}

int Page::add(ControlKind kind, ftxui::Component component) {
  Add(component);
  controls_.push_back({kind, std::move(component)});
  return static_cast<int>(controls_.size()) - 1;
}

const Theme& Page::theme() const {
  return shell_.theme();
}

std::string Page::tr(i18n::Key key) const {
  return std::string(shell_.tr(key));
}

std::string Page::tr(i18n::Key key, i18n::Args args) const {
  return shell_.tr(key, args);
}

ftxui::Component Page::ActiveChild() {
  if (controls_.empty()) {
    return nullptr;
  }
  const std::size_t index = static_cast<std::size_t>(std::clamp(control, 0, static_cast<int>(controls_.size()) - 1));
  return controls_[index].component;
}

void Page::SetActiveChild(ftxui::ComponentBase* child) {
  for (std::size_t i = 0; i < controls_.size(); ++i) {
    if (controls_[i].component.get() == child) {
      control = static_cast<int>(i);
    }
  }
}

// ---------------------------------------------------------------- layout

namespace layout {

ftxui::Element heading(std::string_view text, const Theme& theme) {
  return styled(text, theme.bold());
}

ftxui::Element paragraph(std::string_view text, const Style& style, int width, int indent) {
  const std::string margin(static_cast<std::size_t>(std::max(0, indent)), ' ');
  ftxui::Elements lines;
  for (const std::string& line : text::wrap(text, width - indent)) {
    lines.push_back(styled(margin + line, style));
  }
  return ftxui::vbox(std::move(lines));
}

ftxui::Element rule(const Theme& theme, int width) {
  return styled(text::repeat(theme.sym->rule, width), theme.border(false));
}

int label_width(const std::vector<std::string>& labels, int width) {
  if (width >= 90) {
    return 29;
  }
  int widest = 0;
  for (const std::string& label : labels) {
    widest = std::max(widest, text::width(label));
  }
  return widest + 2;
}

ftxui::Element setting(const Theme& theme, int width, int label_columns, Setting item) {
  ftxui::Elements rows;
  const Style label_style = item.focused ? theme.focus() : theme.text();
  if (label_columns + item.value_width <= width) {
    rows.push_back(ftxui::hbox({
        styled(text::pad(item.label, label_columns), label_style),
        std::move(item.value),
    }));
  } else {
    // no room beside the label: the value goes under it
    rows.push_back(styled(item.label, label_style));
    rows.push_back(ftxui::hbox({ftxui::text("  "), std::move(item.value)}));
  }
  if (!item.hint.empty()) {
    rows.push_back(paragraph(item.hint, theme.muted(), width, 2));
  }
  return ftxui::vbox(std::move(rows));
}

ftxui::Element text_setting(const Theme& theme, int width, int label_columns, std::string_view label,
                            std::string_view value, std::string_view hint) {
  int columns = 0;
  ftxui::Elements lines;
  for (const std::string& line : text::wrap(value, width - label_columns)) {
    columns = std::max(columns, text::width(line));
    lines.push_back(styled(line, theme.text()));
  }
  return setting(theme, width, label_columns,
                 {.label = std::string(label),
                  .value = ftxui::vbox(std::move(lines)),
                  .value_width = columns,
                  .hint = std::string(hint)});
}

}  // namespace layout

}  // namespace app
