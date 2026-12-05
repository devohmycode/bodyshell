// The elements the template adds to FTXUI's: boxes in the theme's characters, the scrolling area, its scroll bar.

#include <doctest/doctest.h>

#include <string>

#include <ftxui/dom/elements.hpp>

#include "elements.hpp"
#include "support.hpp"
#include "theme/theme.hpp"

namespace {

using app::ColorDepth;
using app::Scroll;
using app::Theme;
using test::Rows;

/// Ten numbered rows, the page of the scrolling tests.
ftxui::Element ten_rows() {
  ftxui::Elements rows;
  for (int i = 0; i < 10; ++i) {
    rows.push_back(ftxui::text("row " + std::to_string(i)));
  }
  return ftxui::vbox(std::move(rows));
}

}  // namespace

TEST_SUITE("elements") {
  TEST_CASE("a box is drawn with the theme's characters, its title on the top border") {
    const Theme t(true, ColorDepth::TrueColor, false);
    const Rows rows = test::drawn(
        app::boxed(ftxui::text("Inbox"), *t.sym, {.border = t.border(false), .title = "Folders", .title_style = t.bold()}),
        14, 3);
    CHECK(rows == Rows{"┌ Folders ───┐", "│Inbox       │", "└────────────┘"});

    // the pane's title comes after a piece of border
    const Rows pane = test::drawn(
        app::boxed(ftxui::text("Home"), *t.sym, {.title = "Pages", .title_rule = true, .padding = {.left = 1, .top = 1}}),
        20, 4);
    CHECK(pane == Rows{"┌─ Pages ──────────┐", "│                  │", "│ Home             │", "└──────────────────┘"});
  }

  TEST_CASE("ASCII draws boxes with plus, minus and bar") {
    const Theme t(true, ColorDepth::TrueColor, true);
    const Rows rows = test::drawn(app::boxed(ftxui::text("Inbox"), *t.sym, {.title = "Folders"}), 14, 3);
    CHECK(rows == Rows{"+ Folders ---+", "|Inbox       |", "+------------+"});
    CHECK(test::is_ascii(rows));
  }

  TEST_CASE("a title too long for its box is cut, and a box asks for the room it needs") {
    const Theme t(true, ColorDepth::TrueColor, false);
    const Rows rows = test::drawn(app::boxed(ftxui::text(""), *t.sym, {.title = "A long title"}), 10, 2);
    CHECK(rows[0] == "┌ A lon… ┐");
    // as wide as its title, as tall as its content, when nothing says more
    ftxui::Element box = app::boxed(ftxui::text("ab"), *t.sym, {.title = "Folders", .padding = {.left = 1, .right = 1}});
    box->ComputeRequirement();
    CHECK(box->requirement().min_x == 11);
    CHECK(box->requirement().min_y == 3);
  }

  TEST_CASE("a box with a fill covers what is under it, in its colours") {
    const Theme t(true, ColorDepth::TrueColor, false);
    const ftxui::Screen screen = test::render(
        ftxui::dbox({
            ftxui::text("xxxxxxxx") | t.accent().with_bold(),
            ftxui::hbox({
                app::boxed(ftxui::text("a"), *t.sym, {.border = t.border(true), .fill = t.surface()}) |
                    ftxui::size(ftxui::WIDTH, ftxui::EQUAL, 5),
                ftxui::filler(),
            }),
        }),
        8, 3);
    CHECK(test::rows(screen) == Rows{"┌───┐xxx", "│a  │   ", "└───┘   "});
    CHECK(screen.CellAt(2, 1).background_color == t.p.surface);
    CHECK(screen.CellAt(0, 0).foreground_color == t.p.accent);
    CHECK_FALSE(screen.CellAt(2, 0).bold);
    CHECK(screen.CellAt(6, 0).bold);
  }

  TEST_CASE("a page longer than its area scrolls, and never past its end") {
    Scroll scroll;
    CHECK(test::drawn(app::scrolled(ten_rows(), scroll), 8, 4) == Rows{"row 0   ", "row 1   ", "row 2   ", "row 3   "});
    CHECK(scroll.content == 10);
    CHECK(scroll.viewport == 4);
    CHECK(scroll.max() == 6);

    scroll.by(3);
    CHECK(test::drawn(app::scrolled(ten_rows(), scroll), 8, 4)[0] == "row 3   ");
    scroll.by(100);
    CHECK(scroll.offset == 6);
    CHECK(test::drawn(app::scrolled(ten_rows(), scroll), 8, 4) == Rows{"row 6   ", "row 7   ", "row 8   ", "row 9   "});
    scroll.by(-100);
    CHECK(scroll.offset == 0);

    // an offset left over from a longer page comes back in range
    scroll.offset = 50;
    CHECK(test::drawn(app::scrolled(ten_rows(), scroll), 8, 4)[3] == "row 9   ");
    CHECK(scroll.offset == 6);

    // a page that fits does not scroll
    Scroll fits;
    fits.offset = 3;
    CHECK(test::drawn(app::scrolled(ten_rows(), fits), 8, 12)[0] == "row 0   ");
    CHECK(fits.max() == 0);
  }

  TEST_CASE("the page scrolls to what has the focus, and only as far as needed") {
    Scroll scroll;
    scroll.focus = std::pair{7, 8};
    scroll.follow = true;
    CHECK(test::drawn(app::scrolled(ten_rows(), scroll), 8, 4) == Rows{"row 5   ", "row 6   ", "row 7   ", "row 8   "});
    CHECK_FALSE(scroll.follow);

    scroll.focus = std::pair{2, 2};
    scroll.follow = true;
    CHECK(test::drawn(app::scrolled(ten_rows(), scroll), 8, 4)[0] == "row 2   ");

    // what is already in view stays where it is
    scroll.focus = std::pair{4, 4};
    scroll.follow = true;
    CHECK(test::drawn(app::scrolled(ten_rows(), scroll), 8, 4)[0] == "row 2   ");

    // without follow, the focus does not move the page (the wheel scrolled it away)
    scroll.focus = std::pair{9, 9};
    CHECK(test::drawn(app::scrolled(ten_rows(), scroll), 8, 4)[0] == "row 2   ");
  }

  TEST_CASE("the scroll bar says where the page is, and shows only when there is more") {
    const Theme t(true, ColorDepth::TrueColor, false);
    Scroll scroll;
    const auto bar = [&] {
      Rows column = test::drawn(
          ftxui::hbox({app::scrolled(ten_rows(), scroll) | ftxui::size(ftxui::HEIGHT, ftxui::EQUAL, 6),
                       app::scroll_bar(scroll, *t.sym, t.border(false))}),
          9, 6);
      std::string out;
      for (const std::string& row : column) {
        out += row.substr(8);
      }
      return out;
    };
    // six rows of ten are in view: the first and the last row belong to the box's corners
    CHECK(bar() == " ██││ ");
    scroll.by(100);
    CHECK(bar() == " ││██ ");
    scroll.offset = 2;
    CHECK(bar() == " │██│ ");

    Scroll fits;
    const Rows quiet = test::drawn(ftxui::hbox({app::scrolled(ftxui::text("one"), fits), app::scroll_bar(fits, *t.sym, t.border(false))}), 5, 4);
    CHECK(quiet == Rows{"one  ", "     ", "     ", "     "});
  }
}
