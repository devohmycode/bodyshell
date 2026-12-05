// The Components page (module `gallery`): the nine base components, live in the shell, each used with the keys.

#include <doctest/doctest.h>

#include <chrono>
#include <cstddef>
#include <string>

#include <ftxui/component/event.hpp>

#include "shell.hpp"
#include "support.hpp"

namespace {

using namespace std::chrono_literals;
using app::Focus;
using app::PageId;
using ftxui::Event;
using test::App;
using test::Rows;

/// The controls of the page, in Tab order.
enum Controls { kList, kTable, kField, kCheck, kTabBar, kDelete, kProgress, kSpinner, kNotify };

/// The whole page, in a terminal tall enough to show it all.
Rows page(App& a) {
  return a.draw(100, 120);
}

/// The shell on the Components page, the focus on a control.
struct Gallery : App {
  explicit Gallery(int control) {
    focus(PageId::Components, control);
    REQUIRE(shell().focus() == Focus::Content);
    REQUIRE(shell().page().control == control);
  }
};

}  // namespace

TEST_SUITE("gallery") {
  TEST_CASE("the gallery shows the nine components") {
    Gallery a(kList);
    const Rows s = page(a);
    INFO(test::joined(s));
    for (const char* text : {
             "┌ Folders ",
             "┌ Files ",
             "┌ Your name ",
             "[ ] Send me a weekly summary",
             " General │ Display │ Advanced ",
             "[ Delete the draft… ]",
             "░░░░░   0%",
             "⠋ Stopped",
             "[ Show a notification ]",
         }) {
      CHECK_MESSAGE(test::contains(s, text), text << " is on the page");
    }
    CHECK(a->page().controls().size() == 9u);
    // the pane lists the page in its place: after Home, and after the Agent page when there is one
    std::size_t place = 0;
    while (place + 1 < a->pages().size() && a->pages()[place]->id() != PageId::Components) {
      ++place;
    }
    CHECK(test::contains(s[3 + place], "│ ▸ Components"));
    // the whole page is laid out: nothing is left to scroll in a terminal this tall
    CHECK(a->scroll().max() == 0);
  }

  TEST_CASE("the list moves and picks with the keys") {
    Gallery a(kList);
    CHECK(test::contains(page(a), "Nothing picked yet."));
    CHECK(test::contains(a.draw(100, 120)[119], "↑↓ move  Enter pick"));
    a.press({Event::ArrowDown, Event::Return});
    const Rows s = page(a);
    CHECK(test::contains(s, "▸ Drafts"));
    CHECK(test::contains(s, "Picked: Drafts"));
    // ↑ ↓ stay in the list, also on its last row
    a.press(Event::ArrowDown, 9);
    CHECK(a->page().control == kList);
    CHECK(test::contains(page(a), "▸ Trash"));
  }

  TEST_CASE("the table moves between its rows") {
    Gallery a(kTable);
    a.press({Event::ArrowDown, Event::ArrowDown});
    const Rows s = page(a);
    CHECK(test::contains(s, "▸ CMakeLists.txt"));
    CHECK(test::contains(s, "File"));
    CHECK(test::contains(s, "Lines"));
    CHECK(a->page().control == kTable);  // ↑ ↓ stay in the table
  }

  TEST_CASE("the text field takes every letter, and Enter sends it") {
    Gallery a(kField);
    a.type("Adaq?1");
    CHECK_FALSE(a->quit_requested());  // q and ? are typed into the field
    CHECK_FALSE(a->help_open());
    CHECK(a->page().id() == PageId::Components);
    const Rows typed = page(a);
    CHECK(test::contains(typed, "│Adaq?1"));
    // only Ctrl+C quits from a field, and the status bar says so
    CHECK(test::contains(typed[119], "Enter send"));
    CHECK(test::contains(typed[119], "Ctrl+C quit"));
    a.press({Event::Return});
    const Rows sent = page(a);
    CHECK(test::contains(sent, "Hello, Adaq?1!"));
    CHECK(test::contains(sent, "│Type your name"));  // the field empties once sent
    // an empty field asks for a name
    a.press({Event::Return});
    CHECK(test::contains(page(a), "Type a name first."));
    // ↑ ↓ leave the field for the control before or after
    a.press({Event::ArrowDown});
    CHECK(a->page().control == kCheck);
    a.press({Event::ArrowUp, Event::Escape});
    CHECK(a->focus() == Focus::Pane);
  }

  TEST_CASE("Space ticks the checkbox") {
    Gallery a(kCheck);
    a.press({Event::Character(' ')});
    CHECK(test::contains(page(a), "[✓] Send me a weekly summary"));
    a.press({Event::Return});
    CHECK(test::contains(page(a), "[ ] Send me a weekly summary"));
  }

  TEST_CASE("the arrows open another tab") {
    Gallery a(kTabBar);
    CHECK(test::contains(page(a), "The General tab is open."));
    a.press({Event::ArrowRight});
    CHECK(test::contains(page(a), "The Display tab is open."));
    a.press({Event::ArrowLeft, Event::ArrowLeft});
    CHECK(test::contains(page(a), "The Advanced tab is open."));
  }

  TEST_CASE("the dialog asks before deleting") {
    Gallery a(kDelete);
    a.press({Event::Return});
    CHECK(a->dialog_open());
    CHECK(test::contains(page(a), "Delete the draft?"));
    // the page behind does not take the keys
    a.press({Event::Tab});
    CHECK(a->page().control == kDelete);
    a.press({Event::Tab, Event::Return});
    CHECK(test::contains(page(a), "The draft was kept."));  // the dialog starts on Cancel
    a.press({Event::Return, Event::ArrowLeft, Event::Return});
    const Rows s = page(a);
    CHECK(test::contains(s, "The draft was deleted."));
    CHECK(test::contains(s, "Draft deleted"));
  }

  TEST_CASE("the progress bar changes and fills by itself") {
    Gallery a(kProgress);
    a.press(Event::ArrowRight, 3);
    CHECK(test::contains(page(a), " 30%"));
    a.press({Event::Return});
    CHECK(a->tick());  // something moves: the shell draws again soon
    a.advance(5s);
    CHECK(test::contains(page(a), "100%"));
    CHECK_FALSE(a->tick());
  }

  TEST_CASE("the spinner turns while it works") {
    Gallery a(kSpinner);
    CHECK_FALSE(a->tick());
    a.press({Event::Return});
    CHECK(a->tick());
    a.advance(250ms);
    CHECK(test::contains(page(a), "⠹ Working…"));
    a.press({Event::Character(' ')});
    CHECK(test::contains(page(a), "⠋ Stopped"));
    CHECK_FALSE(a->tick());
  }

  TEST_CASE("the notification goes away by itself") {
    Gallery a(kNotify);
    a.press({Event::Return});
    const Rows s = a.draw(80, 24);
    INFO(test::joined(s));
    CHECK(test::contains(s, "This notification goes away by itself."));
    // at the bottom right of the content, over the page
    const int row = test::row_of(s, "This notification goes away by itself.");
    CHECK(row == 20);
    // then a blank column, the padding, and the border, where the scroll bar is: the page is scrolled to its end
    CHECK(test::ends_with(test::trimmed(s[21]), "┘  █"));
    CHECK(a->tick());
    a.advance(3s);
    CHECK_FALSE(test::contains(a.draw(80, 24), "This notification"));
    CHECK_FALSE(a->tick());
  }

  TEST_CASE("the page scrolls to the component that has the focus, at 80 by 24") {
    Gallery a(kNotify);
    const Rows s = a.draw(80, 24);
    INFO(test::joined(s));
    CHECK(test::contains(s, "[ Show a notification ]"));
    CHECK(a->scroll().offset == a->scroll().max());
    // and back to the top with the first one
    a.press(Event::TabReverse, kNotify);
    CHECK(a->page().control == kList);
    CHECK(test::contains(a.draw(80, 24), "┌ Folders "));
    CHECK(a->scroll().offset < 12);
  }

  TEST_CASE("a click picks a row of the list, ticks the box and opens a tab") {
    Gallery a(kNotify);
    const Rows s = page(a);
    const int drafts = test::row_of(s, "Drafts");
    REQUIRE(drafts > 0);
    a.click(test::column_of(s[static_cast<std::size_t>(drafts)], "Drafts") + 1, drafts);
    CHECK(a->page().control == kList);
    CHECK(test::contains(page(a), "Picked: Drafts"));

    const int box = test::row_of(s, "[ ] Send me");
    a.click(test::column_of(s[static_cast<std::size_t>(box)], "[ ] Send me") + 1, box);
    CHECK(a->page().control == kCheck);
    CHECK(test::contains(page(a), "[✓] Send me a weekly summary"));

    const int tabs = test::row_of(s, " General │ Display ");
    a.click(test::column_of(s[static_cast<std::size_t>(tabs)], "Advanced") + 1, tabs);
    CHECK(a->page().control == kTabBar);
    CHECK(test::contains(page(a), "The Advanced tab is open."));

    const int file = test::row_of(s, "README.md");
    a.click(test::column_of(s[static_cast<std::size_t>(file)], "README.md") + 1, file);
    CHECK(a->page().control == kTable);
    CHECK(test::contains(page(a), "▸ README.md"));
  }
}
