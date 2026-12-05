#include "elements.hpp"

#include <memory>
#include <vector>

#include <ftxui/dom/node.hpp>
#include <ftxui/screen/screen.hpp>
#include <ftxui/screen/string.hpp>
#include <ftxui/util/autoreset.hpp>

#include "text.hpp"

namespace app {

namespace {

using ftxui::Box;
using ftxui::Cell;
using ftxui::Element;
using ftxui::Screen;

/// Draws its child, the cells of its box in a style first.
class Styled : public ftxui::Node {
 public:
  Styled(Element child, const Style& style) : Node({std::move(child)}), style_(style) {}

  void SetBox(Box box) override {
    Node::SetBox(box);
    children_[0]->SetBox(box);
  }

  void Render(Screen& screen) override {
    const Box area = Box::Intersection(box_, screen.stencil);
    for (int y = area.y_min; y <= area.y_max; ++y) {
      for (int x = area.x_min; x <= area.x_max; ++x) {
        style_.paint(screen.CellAt(x, y));
      }
    }
    Node::Render(screen);
  }

 private:
  Style style_;
};

/// Gives its child a set number of columns, no more and no fewer.
class FixedWidth : public ftxui::Node {
 public:
  FixedWidth(Element child, int columns) : Node({std::move(child)}), columns_(std::max(0, columns)) {}

  void ComputeRequirement() override {
    Node::ComputeRequirement();
    requirement_.min_x = columns_;
    requirement_.flex_grow_x = 0;
    requirement_.flex_shrink_x = 0;
  }

  void SetBox(Box box) override {
    box.x_max = std::min(box.x_max, box.x_min + columns_ - 1);
    Node::SetBox(box);
    children_[0]->SetBox(box);
  }

 private:
  int columns_;
};

/// A box around its child: border, title, padding, and a fill when it covers what is under it.
class Boxed : public ftxui::Node {
 public:
  Boxed(Element child, const Symbols& symbols, BoxStyle style)
      : Node({std::move(child)}), chars_(symbols.border), ellipsis_(symbols.ellipsis), style_(std::move(style)) {}

  void ComputeRequirement() override {
    Node::ComputeRequirement();
    const Padding& pad = style_.padding;
    requirement_.min_x += 2 + pad.left + pad.right;
    requirement_.min_y += 2 + pad.top + pad.bottom;
    if (!style_.title.empty()) {
      requirement_.min_x = std::max(requirement_.min_x, text::width(style_.title) + 4 + (style_.title_rule ? 1 : 0));
    }
    requirement_.focused.box.Shift(1 + pad.left, 1 + pad.top);
  }

  void SetBox(Box box) override {
    Node::SetBox(box);
    const Padding& pad = style_.padding;
    box.x_min += 1 + pad.left;
    box.x_max -= 1 + pad.right;
    box.y_min += 1 + pad.top;
    box.y_max -= 1 + pad.bottom;
    children_[0]->SetBox(box);
  }

  void Render(Screen& screen) override {
    const Box& b = box_;
    if (b.x_max <= b.x_min || b.y_max <= b.y_min) {
      return;  // no room for a box
    }
    if (style_.fill) {
      const Box area = Box::Intersection(b, screen.stencil);
      for (int y = area.y_min; y <= area.y_max; ++y) {
        for (int x = area.x_min; x <= area.x_max; ++x) {
          Cell& cell = screen.CellAt(x, y);
          cell = Cell();
          cell.character = " ";
          style_.fill->paint(cell);
        }
      }
    }
    {
      // the content stays inside the border
      const Box inside{b.x_min + 1, b.x_max - 1, b.y_min + 1, b.y_max - 1};
      const ftxui::AutoReset<Box> clip(&screen.stencil, Box::Intersection(inside, screen.stencil));
      Node::Render(screen);
    }
    const auto put = [&](int x, int y, std::string_view character, const Style& style) {
      Cell& cell = screen.CellAt(x, y);
      cell.character = std::string(character);
      style.paint(cell);
    };
    put(b.x_min, b.y_min, chars_.top_left, style_.border);
    put(b.x_max, b.y_min, chars_.top_right, style_.border);
    put(b.x_min, b.y_max, chars_.bottom_left, style_.border);
    put(b.x_max, b.y_max, chars_.bottom_right, style_.border);
    for (int x = b.x_min + 1; x < b.x_max; ++x) {
      put(x, b.y_min, chars_.horizontal, style_.border);
      put(x, b.y_max, chars_.horizontal, style_.border);
    }
    for (int y = b.y_min + 1; y < b.y_max; ++y) {
      put(b.x_min, y, chars_.vertical, style_.border);
      put(b.x_max, y, chars_.vertical, style_.border);
    }
    draw_title(put);
  }

 private:
  /// The title on the top border, between two spaces, cut when the box is too narrow for it.
  template <typename Put>
  void draw_title(const Put& put) const {
    if (style_.title.empty()) {
      return;
    }
    int x = box_.x_min + 1 + (style_.title_rule ? 1 : 0);
    const int room = box_.x_max - x;  // the cells before the corner
    if (room < 3) {
      return;
    }
    const std::string label = " " + text::truncate(style_.title, room - 2, ellipsis_) + " ";
    for (const std::string& glyph : ftxui::Utf8ToGlyphs(label)) {
      put(x++, box_.y_min, glyph, style_.title_style);
    }
  }

  BorderChars chars_;
  std::string_view ellipsis_;
  BoxStyle style_;
};

/// A window on its child: the rows from the scroll's offset on.
class Scrolled : public ftxui::Node {
 public:
  Scrolled(Element child, Scroll& scroll) : Node({std::move(child)}), scroll_(scroll) {}

  void ComputeRequirement() override {
    Node::ComputeRequirement();
    scroll_.content = requirement_.min_y;
    // it takes the room it is given, whatever the page needs
    requirement_.min_x = 0;
    requirement_.min_y = 0;
    requirement_.flex_grow_x = 1;
    requirement_.flex_grow_y = 1;
    requirement_.flex_shrink_x = 1;
    requirement_.flex_shrink_y = 1;
  }

  void SetBox(Box box) override {
    Node::SetBox(box);
    scroll_.box = box;
    scroll_.viewport = box.y_max - box.y_min + 1;
    if (scroll_.follow && scroll_.focus) {
      const auto [top, bottom] = *scroll_.focus;
      if (top < scroll_.offset) {
        scroll_.offset = top;
      } else if (bottom >= scroll_.offset + scroll_.viewport) {
        scroll_.offset = std::min(top, bottom - scroll_.viewport + 1);
      }
    }
    scroll_.follow = false;
    scroll_.offset = std::clamp(scroll_.offset, 0, scroll_.max());
    box.y_min -= scroll_.offset;
    box.y_max = box.y_min + std::max(scroll_.content, 1) - 1;
    children_[0]->SetBox(box);
  }

  void Render(Screen& screen) override {
    const Box visible = Box::Intersection(box_, screen.stencil);
    // The text cursor of a field scrolled out of view would show over something else: hide it.
    const Screen::Cursor cursor = screen.cursor();
    if (requirement_.focused.enabled && cursor.shape != Screen::Cursor::Hidden &&
        !visible.Contain(cursor.x, cursor.y)) {
      screen.SetCursor({screen.dimx() - 1, screen.dimy() - 1, Screen::Cursor::Hidden});
    }
    const ftxui::AutoReset<Box> clip(&screen.stencil, visible);
    Node::Render(screen);
  }

 private:
  Scroll& scroll_;
};

/// The scroll bar of a `Scroll`, in the rows of its box between the first and the last.
class ScrollBar : public ftxui::Node {
 public:
  ScrollBar(const Scroll& scroll, const Symbols& symbols, const Style& style)
      : scroll_(scroll), track_(symbols.border.vertical), thumb_(symbols.thumb), style_(style) {}

  void ComputeRequirement() override { requirement_.min_x = 1; }

  void Render(Screen& screen) override {
    const int rows = box_.y_max - box_.y_min - 1;
    const int max = scroll_.max();
    if (max <= 0 || rows <= 0) {
      return;
    }
    const int thumb = std::clamp(rows * scroll_.viewport / std::max(scroll_.content, 1), 1, rows);
    const int start = ((rows - thumb) * std::clamp(scroll_.offset, 0, max) + max / 2) / max;
    for (int row = 0; row < rows; ++row) {
      Cell& cell = screen.CellAt(box_.x_min, box_.y_min + 1 + row);
      cell.character = std::string(row >= start && row < start + thumb ? thumb_ : track_);
      style_.paint(cell);
    }
  }

 private:
  const Scroll& scroll_;
  std::string_view track_;
  std::string_view thumb_;
  Style style_;
};

}  // namespace

Element in_style(Element element, const Style& style) {
  return std::make_shared<Styled>(std::move(element), style);
}

Element styled(std::string_view text, const Style& style) {
  return in_style(ftxui::text(text), style);
}

ftxui::Decorator fixed_width(int columns) {
  return [columns](Element child) -> Element { return std::make_shared<FixedWidth>(std::move(child), columns); };
}

Element boxed(Element child, const Symbols& symbols, BoxStyle style) {
  return std::make_shared<Boxed>(std::move(child), symbols, std::move(style));
}

Element scrolled(Element child, Scroll& scroll) {
  return std::make_shared<Scrolled>(std::move(child), scroll);
}

Element scroll_bar(const Scroll& scroll, const Symbols& symbols, const Style& style) {
  return std::make_shared<ScrollBar>(scroll, symbols, style);
}

}  // namespace app
