// The pages. Each one lays itself out as a `Doc`, a column of items as wide as the content area; a control's item
// carries its number in the page's Tab order. The shell shows the rows of the column that fit, so that every
// page scrolls when it is longer than the area, and scrolls to the control that takes the focus.
//
// To add a page: a value in `PageId`, a file here with a class that derives from `Page` and a function that
// makes it, and its line in `Shell::Shell` (src/shell.cpp). README, "Adding a page".
#pragma once

#include <memory>
#include <optional>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

#include <ftxui/component/component_base.hpp>
#include <ftxui/dom/elements.hpp>

#include "i18n/i18n.hpp"
#include "theme/theme.hpp"

namespace app {

class Shell;

/// The pages of the navigation pane, in its order (1 … 9 open them).
enum class PageId {
  Home,
  // @bodyshell:if agents
  Agent,
  // @bodyshell:end
  // @bodyshell:if gallery
  Components,
  // @bodyshell:end
  Appearance,
  About,
};

/// What kind of control has the focus: it says which keys the status bar shows.
enum class ControlKind {
  /// Radio buttons.
  Choice,
  /// A dropdown list.
  Select,
  Button,
  List,
  Table,
  /// A text field: it takes every printable key.
  Field,
  Check,
  Tabs,
  Progress,
  /// Something Enter starts and stops (the spinner).
  Toggle,
};

/// A page laid out: its items, from top to bottom.
class Doc {
 public:
  /// Adds an item: a title, a paragraph, a card.
  void add(ftxui::Element item);
  /// Adds the item of a control, by its number in the page's Tab order.
  void add(ftxui::Element item, int control);
  /// Adds an empty row.
  void blank();

  /// The rows the page takes.
  [[nodiscard]] int height() const { return height_; }
  /// The first and the last row of a control's item.
  [[nodiscard]] std::optional<std::pair<int, int>> rows(int control) const;
  /// The items, one under the other.
  [[nodiscard]] ftxui::Element element() &&;

 private:
  struct Rows {
    int control;
    int first;
    int last;
  };

  ftxui::Elements items_;
  std::vector<Rows> controls_;
  int height_ = 0;
};

/// A page: what the pane names it, how it is laid out, and its controls in Tab order. Each control is an FTXUI
/// component, which draws itself in the page's layout and takes the keys while it has the focus.
class Page : public ftxui::ComponentBase {
 public:
  struct Control {
    ControlKind kind;
    ftxui::Component component;
  };

  Page(Shell& shell, PageId id);

  [[nodiscard]] PageId id() const { return id_; }
  /// The page's name, in the pane and the header.
  [[nodiscard]] virtual i18n::Key title() const = 0;
  /// The page laid out for a content area `width` columns wide.
  [[nodiscard]] virtual Doc body(int width) = 0;
  /// Time goes by: returns whether something on the page moves by itself (the shell then draws again soon).
  virtual bool tick() { return false; }
  /// Whether a list of the page is open over it: Enter and Esc then mean something else, which the status bar says.
  [[nodiscard]] virtual bool list_open() const { return false; }

  [[nodiscard]] const std::vector<Control>& controls() const { return controls_; }
  /// The control that has the focus while the focus is in the content.
  int control = 0;
  /// Whether control `index` has the focus.
  [[nodiscard]] bool focused(int index) const;

 protected:
  /// Adds a control at the end of the Tab order; returns its number.
  int add(ControlKind kind, ftxui::Component component);

  [[nodiscard]] const Theme& theme() const;
  [[nodiscard]] std::string tr(i18n::Key key) const;
  [[nodiscard]] std::string tr(i18n::Key key, i18n::Args args) const;

  Shell& shell_;

 private:
  ftxui::Component ActiveChild() override;
  void SetActiveChild(ftxui::ComponentBase* child) override;

  PageId id_;
  std::vector<Control> controls_;
};

/// The pages, each in its file.
[[nodiscard]] std::shared_ptr<Page> home_page(Shell& shell);
// @bodyshell:if gallery
[[nodiscard]] std::shared_ptr<Page> components_page(Shell& shell);
// @bodyshell:end
[[nodiscard]] std::shared_ptr<Page> appearance_page(Shell& shell);
[[nodiscard]] std::shared_ptr<Page> about_page(Shell& shell);

// ---------------------------------------------------------------- what pages are laid out with

namespace layout {

/// A page's title or a heading, in bold.
[[nodiscard]] ftxui::Element heading(std::string_view text, const Theme& theme);

/// A paragraph wrapped to `width`, `indent` columns in.
[[nodiscard]] ftxui::Element paragraph(std::string_view text, const Style& style, int width, int indent = 0);

/// A horizontal rule `width` columns wide.
[[nodiscard]] ftxui::Element rule(const Theme& theme, int width);

/// The label column of a page of settings: 29 columns on a wide screen, else just wider than its longest label.
[[nodiscard]] int label_width(const std::vector<std::string>& labels, int width);

/// A setting: its label in the label column, its value beside it (or under it when there is no room), and its
/// hint under both in muted text.
struct Setting {
  std::string label = {};
  /// Whether its control has the focus: the label then stands out.
  bool focused = false;
  ftxui::Element value = nullptr;
  /// The columns the value takes.
  int value_width = 0;
  /// A line or two of explanation, when not empty.
  std::string hint = {};
};
[[nodiscard]] ftxui::Element setting(const Theme& theme, int width, int label_columns, Setting item);

/// A setting that only shows a text, wrapped beside its label.
[[nodiscard]] ftxui::Element text_setting(const Theme& theme, int width, int label_columns, std::string_view label,
                                          std::string_view value, std::string_view hint = {});

}  // namespace layout

}  // namespace app
