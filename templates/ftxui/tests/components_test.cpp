// The base components, each drawn on FTXUI's screen in memory and given its keys: the nine of every terminal
// template (list, table, text field, checkbox, tabs, dialog, progress bar, spinner, toast), and the button, the
// radio buttons and the dropdown list of the Appearance page.

#include <doctest/doctest.h>

#include <chrono>
#include <memory>
#include <optional>
#include <string>
#include <vector>

#include <ftxui/component/component.hpp>
#include <ftxui/component/event.hpp>
#include <ftxui/dom/elements.hpp>

#include "components/button.hpp"
#include "components/checkbox.hpp"
#include "components/dialog.hpp"
#include "components/list.hpp"
#include "components/progress.hpp"
#include "components/radio.hpp"
#include "components/select.hpp"
#include "components/spinner.hpp"
#include "components/table.hpp"
#include "components/tabs.hpp"
#include "components/text_field.hpp"
#include "components/toast.hpp"
#include "support.hpp"
#include "theme/theme.hpp"

namespace {

using namespace app::components;
using namespace std::chrono_literals;
using app::ColorDepth;
using app::Theme;
using ftxui::Event;
using test::Rows;

/// The dark theme in truecolor, with Unicode symbols.
Theme dark() {
  return Theme(true, ColorDepth::TrueColor, false);
}

/// The same theme with ASCII symbols.
Theme ascii() {
  return Theme(true, ColorDepth::TrueColor, true);
}

/// Draws a component on a screen of `width` × `height`.
ftxui::Screen screen_of(const ftxui::Component& component, int width, int height) {
  return test::render(component->Render(), width, height);
}

Rows draw(const ftxui::Component& component, int width, int height) {
  return test::rows(screen_of(component, width, height));
}

/// A component that takes the focus away from the one beside it.
ftxui::Component other() {
  return ftxui::Renderer([](bool /*focused*/) { return ftxui::text(""); });
}

/// A clock the test moves by hand.
struct Clock {
  std::chrono::steady_clock::time_point now = std::chrono::steady_clock::now();
  auto reader() {
    return [this] { return now; };
  }
};

}  // namespace

TEST_SUITE("components") {
  TEST_CASE("button: drawn between brackets, pressed by Enter, Space and a click") {
    const Theme t = dark();
    int presses = 0;
    const auto button = std::make_shared<Button>(t, [&] { ++presses; });
    button->label = "Restore";
    // in a row, as on a page: alone, an element takes the whole screen, and so would the button's clickable area
    const ftxui::Screen screen = test::render(ftxui::hbox({button->Render(), ftxui::filler()}), 16, 1);
    CHECK(test::rows(screen)[0] == "[ Restore ]     ");
    CHECK(button->width() == 11);
    // it stands out with the focus
    CHECK(screen.CellAt(2, 0).background_color == t.p.accent);

    CHECK(test::press(button, Event::Return));
    CHECK(test::press(button, Event::Character(' ')));
    CHECK(presses == 2);
    CHECK_FALSE(test::press(button, Event::ArrowDown));
    CHECK(test::press(button, test::click_at(3, 0)));
    CHECK(presses == 3);
    CHECK_FALSE(test::press(button, test::click_at(14, 0)));

    // without the focus it is plain text, whatever the mouse did before
    const auto holder = ftxui::Container::Vertical({button, other()});
    static_cast<void>(test::press(holder, Event::ArrowDown));
    const ftxui::Screen plain = screen_of(holder, 16, 2);
    CHECK(plain.CellAt(2, 0).background_color == ftxui::Color(ftxui::Color::Default));
    CHECK(plain.CellAt(2, 0).foreground_color == t.p.text);
  }

  TEST_CASE("selectable list: the selected row has the pointer and moves with the keys") {
    const Theme t = dark();
    std::optional<int> picked;
    const auto list = std::make_shared<SelectList>(t, [&](int row) { picked = row; });
    list->title = "Folders";
    list->items = {"Inbox", "Drafts", "Sent"};
    list->width = 14;
    CHECK(draw(list, 20, 5) == Rows{"┌ Folders ───┐      ", "│▸ Inbox     │      ", "│  Drafts    │      ",
                                   "│  Sent      │      ", "└────────────┘      "});

    CHECK(test::press(list, Event::ArrowDown));
    CHECK(test::press(list, Event::Character('j')));
    CHECK(test::press(list, Event::ArrowDown));  // the last row stays selected, and the list keeps the key
    CHECK(list->selected == 2);
    CHECK(test::press(list, Event::Character('k')));
    CHECK(list->selected == 1);
    CHECK(test::press(list, Event::Home));
    CHECK(list->selected == 0);
    CHECK(test::press(list, Event::End));
    CHECK(list->selected == 2);
    CHECK_FALSE(test::press(list, Event::ArrowLeft));
    CHECK_FALSE(picked);
    CHECK(test::press(list, Event::Return));
    CHECK(picked == 2);

    // the focused list's selected row is on the accent
    list->selected = 1;
    const ftxui::Screen screen = screen_of(list, 14, 5);
    CHECK(test::rows(screen)[2] == "│▸ Drafts    │");
    CHECK(screen.CellAt(3, 2).background_color == t.p.accent);
    CHECK(screen.CellAt(3, 2).foreground_color == t.p.background);
    CHECK(screen.CellAt(0, 0).foreground_color == t.p.accent);

    // a click selects and picks the row under it
    CHECK(test::press(list, test::click_at(4, 1)));
    CHECK(list->selected == 0);
    CHECK(picked == 0);
    CHECK(test::press(list, Event::Character(' ')));
    CHECK(picked == 0);

    // without the focus, the selected row is on the surface and the border is plain
    const auto holder = ftxui::Container::Vertical({list, other()});
    static_cast<void>(test::press(holder, Event::Tab));
    const ftxui::Screen plain = screen_of(holder, 14, 6);
    CHECK(plain.CellAt(3, 1).background_color == t.p.surface);
    CHECK(plain.CellAt(0, 0).foreground_color == t.p.border);
  }

  TEST_CASE("table: the header and the selected row are drawn, and the keys move it") {
    const Theme t = dark();
    const auto table = std::make_shared<DataTable>(t);
    table->title = "Files";
    table->header = {"File", "Lines"};
    table->rows = {{"main.cpp", "120"}, {"fr.hpp", "90"}};
    table->width = 22;
    const ftxui::Screen screen = screen_of(table, 24, 5);
    CHECK(test::rows(screen) == Rows{"┌ Files ─────────────┐  ", "│  File         Lines│  ", "│▸ main.cpp     120  │  ",
                                     "│  fr.hpp       90   │  ", "└────────────────────┘  "});
    // the header is bold, the selected row on the accent from one border to the other
    CHECK(screen.CellAt(3, 1).bold);
    CHECK(screen.CellAt(1, 2).background_color == t.p.accent);
    CHECK(screen.CellAt(20, 2).background_color == t.p.accent);
    CHECK(screen.CellAt(1, 3).background_color == ftxui::Color(ftxui::Color::Default));

    CHECK(test::press(table, Event::ArrowDown));
    CHECK(table->selected == 1);
    CHECK(test::press(table, Event::ArrowDown));  // it keeps the key on its last row
    CHECK(table->selected == 1);
    CHECK(draw(table, 22, 5)[3] == "│▸ fr.hpp       90   │");
    CHECK(test::press(table, Event::Character('k')));
    CHECK(table->selected == 0);
    CHECK(test::press(table, Event::End));
    CHECK(table->selected == 1);
    CHECK(test::press(table, Event::Home));
    CHECK(table->selected == 0);
    CHECK_FALSE(test::press(table, Event::Return));

    // a click selects the row under it; the header is not a row
    CHECK(test::press(table, test::click_at(10, 3)));
    CHECK(table->selected == 1);
    CHECK_FALSE(test::press(table, test::click_at(10, 1)));
    CHECK(table->selected == 1);
  }

  TEST_CASE("text field: letters are typed and erased where the cursor is, Enter sends") {
    const Theme t = dark();
    int sent = 0;
    const auto field = std::make_shared<TextField>(t, [&] { ++sent; });
    field->title = "Name";
    field->placeholder = "Type a name";
    field->width = 16;
    CHECK(draw(field, 16, 3) == Rows{"┌ Name ────────┐", "│Type a name   │", "└──────────────┘"});

    for (const char c : std::string("Aa")) {
      CHECK(test::press(field, Event::Character(c)));
    }
    CHECK(test::press(field, Event::ArrowLeft));
    CHECK(test::press(field, Event::Character('d')));
    CHECK(field->value == "Ada");
    CHECK(test::press(field, Event::End));
    CHECK(test::press(field, Event::Backspace));
    CHECK(field->value == "Ad");
    CHECK(test::press(field, Event::Home));
    CHECK(test::press(field, Event::Delete));
    CHECK(field->value == "d");
    // q, ? and the digits are letters like the others while the field has the focus
    for (const char c : std::string("q?1 j")) {
      CHECK(test::press(field, Event::Character(c)));
    }
    CHECK(field->value == "q?1 jd");
    // ↑ ↓, Tab and Esc are not the field's
    CHECK_FALSE(test::press(field, Event::ArrowUp));
    CHECK_FALSE(test::press(field, Event::ArrowDown));
    CHECK_FALSE(test::press(field, Event::Tab));
    CHECK_FALSE(test::press(field, Event::Escape));
    CHECK(sent == 0);
    CHECK(test::press(field, Event::Return));
    CHECK(sent == 1);
    CHECK(field->value == "q?1 jd");
    field->clear();
    CHECK(field->value.empty());
  }

  TEST_CASE("text field: the box shows the text and the terminal's cursor where the next letter goes") {
    const Theme t = dark();
    const auto field = std::make_shared<TextField>(t, [] {});
    field->title = "Name";
    field->placeholder = "Type a name";
    field->width = 16;
    for (const char c : std::string("Ada")) {
      static_cast<void>(test::press(field, Event::Character(c)));
    }
    const ftxui::Screen screen = screen_of(field, 16, 3);
    CHECK(test::rows(screen) == Rows{"┌ Name ────────┐", "│Ada           │", "└──────────────┘"});
    CHECK(screen.cursor().x == 4);
    CHECK(screen.cursor().y == 1);
    CHECK(screen.cursor().shape != ftxui::Screen::Cursor::Hidden);
    CHECK(screen.CellAt(0, 0).foreground_color == t.p.accent);

    // the text scrolls so that the cursor stays in the box
    for (const char c : std::string(" Lovelace, countess")) {
      static_cast<void>(test::press(field, Event::Character(c)));
    }
    const ftxui::Screen longer = screen_of(field, 16, 3);
    CHECK(test::contains(test::rows(longer)[1], "countess"));
    CHECK(longer.cursor().x <= 14);

    // an empty field shows what to type, in muted text
    field->clear();
    const ftxui::Screen empty = screen_of(field, 16, 3);
    CHECK(test::rows(empty)[1] == "│Type a name   │");
    CHECK(empty.CellAt(1, 1).foreground_color == t.p.text_muted);
    CHECK(empty.cursor().x == 1);
  }

  TEST_CASE("checkbox: Space and Enter tick it, and so does a click") {
    const Theme t = dark();
    const auto box = std::make_shared<Checkbox>(t);
    box->label = "Summary";
    CHECK(draw(box, 12, 1)[0] == "[ ] Summary ");
    CHECK(test::press(box, Event::Character(' ')));
    CHECK(box->checked);
    const ftxui::Screen screen = screen_of(box, 12, 1);
    CHECK(test::rows(screen)[0] == "[✓] Summary ");
    CHECK(screen.CellAt(1, 0).foreground_color == t.p.accent);
    CHECK(test::press(box, Event::Return));
    CHECK_FALSE(box->checked);
    CHECK_FALSE(test::press(box, Event::ArrowDown));
    CHECK(test::press(box, test::click_at(5, 0)));
    CHECK(box->checked);

    const Theme a = ascii();
    const auto plain = std::make_shared<Checkbox>(a);
    plain->label = "Summary";
    plain->checked = true;
    CHECK(draw(plain, 12, 1)[0] == "[x] Summary ");
  }

  TEST_CASE("tabs: the arrows open the next tab, round") {
    const Theme t = dark();
    const auto tabs = std::make_shared<TabBar>(t);
    tabs->titles = {"General", "Display"};
    const ftxui::Screen screen = screen_of(tabs, 20, 1);
    CHECK(test::rows(screen)[0] == " General │ Display  ");
    // the open tab stands out, the others are muted
    CHECK(screen.CellAt(2, 0).background_color == t.p.accent);
    CHECK(screen.CellAt(12, 0).foreground_color == t.p.text_muted);

    CHECK(test::press(tabs, Event::ArrowRight));
    CHECK(tabs->selected == 1);
    CHECK(test::press(tabs, Event::ArrowRight));
    CHECK(tabs->selected == 0);
    CHECK(test::press(tabs, Event::ArrowLeft));
    CHECK(tabs->selected == 1);
    CHECK(test::press(tabs, Event::Character('h')));
    CHECK(tabs->selected == 0);
    CHECK_FALSE(test::press(tabs, Event::ArrowDown));
    // a click opens the tab under it
    CHECK(test::press(tabs, test::click_at(12, 0)));
    CHECK(tabs->selected == 1);
  }

  TEST_CASE("dialog: it asks, and the keys answer") {
    const Theme t = dark();
    std::vector<bool> answers;
    const auto make = [&](bool danger) {
      return std::make_shared<Dialog>(
          t, Dialog::Texts{"Delete the draft?", "The draft will be gone for good.", "Delete", "Cancel"}, danger,
          [&](bool confirmed) { answers.push_back(confirmed); });
    };
    auto dialog = make(true);
    const ftxui::Screen screen = test::render(dialog->Render() | ftxui::center, 60, 12);
    const Rows rows = test::rows(screen);
    CHECK(test::contains(rows[2], "┌ Delete the draft? ─"));
    CHECK(test::contains(rows[4], "The draft will be gone for good."));
    CHECK(test::contains(rows[6], "[ Delete ]  [ Cancel ]"));
    CHECK(test::starts_with(rows[8], "  └"));
    // it covers what is under it, on the surface
    CHECK(screen.CellAt(10, 4).background_color == t.p.surface);
    // a dialog that deletes starts on Cancel, and shows its confirmation in the danger colour
    const int cancel = test::column_of(rows[6], "[ Cancel ]");
    const int confirm = test::column_of(rows[6], "[ Delete ]");
    CHECK(screen.CellAt(cancel, 6).background_color == t.p.accent);
    CHECK(screen.CellAt(confirm, 6).foreground_color == t.p.danger);

    CHECK(test::press(dialog, Event::Return));
    CHECK(answers == std::vector<bool>{false});

    dialog = make(true);
    CHECK(test::press(dialog, Event::ArrowLeft));
    CHECK(answers.size() == 1);
    CHECK(test::press(dialog, Event::Character(' ')));
    CHECK(answers == std::vector<bool>{false, true});
    // a dialog answers once
    static_cast<void>(test::press(dialog, Event::Return));
    CHECK(answers.size() == 2);

    dialog = make(true);
    CHECK(test::press(dialog, Event::Tab));
    CHECK(test::press(dialog, Event::Tab));
    CHECK(test::press(dialog, Event::Escape));
    CHECK(answers == std::vector<bool>{false, true, false});

    // a dialog that loses nothing starts on its confirmation
    dialog = make(false);
    CHECK(test::press(dialog, Event::Return));
    CHECK(answers.back());

    // a click presses the button under it
    dialog = make(true);
    const Rows again = test::drawn(dialog->Render() | ftxui::center, 60, 12);
    CHECK(test::press(dialog, test::click_at(test::column_of(again[6], "[ Delete ]") + 2, 6)));
    CHECK(answers.size() == 5);
    CHECK(answers.back());
  }

  TEST_CASE("progress bar: the arrows change it and Enter fills it over time") {
    const Theme t = dark();
    Clock clock;
    const auto bar = std::make_shared<Progress>(t, clock.reader());
    bar->width = 16;
    CHECK(draw(bar, 16, 1)[0] == "░░░░░░░░░░   0% ");
    CHECK(test::press(bar, Event::ArrowRight));
    CHECK(test::press(bar, Event::Character('l')));
    const ftxui::Screen screen = screen_of(bar, 16, 1);
    CHECK(test::rows(screen)[0] == "██░░░░░░░░  20% ");
    CHECK(screen.CellAt(0, 0).foreground_color == t.p.accent);
    CHECK(screen.CellAt(5, 0).foreground_color == t.p.text_muted);
    CHECK(test::press(bar, Event::ArrowLeft));
    CHECK(bar->percent == 10);
    CHECK(test::press(bar, Event::ArrowLeft));
    CHECK(test::press(bar, Event::ArrowLeft));
    CHECK(bar->percent == 0);
    CHECK_FALSE(test::press(bar, Event::ArrowUp));

    bar->percent = 20;
    CHECK(test::press(bar, Event::Return));
    CHECK(bar->running());
    clock.now += 250ms;
    bar->tick();
    CHECK(bar->percent == 24);
    clock.now += 50ms;
    bar->tick();
    CHECK(bar->percent == 26);
    // Space stops it, and starts it again
    CHECK(test::press(bar, Event::Character(' ')));
    CHECK_FALSE(bar->running());
    clock.now += 10s;
    bar->tick();
    CHECK(bar->percent == 26);
    CHECK(test::press(bar, Event::Return));
    clock.now += 10s;
    bar->tick();
    CHECK(bar->percent == 100);
    CHECK_FALSE(bar->running());  // a full bar stops
    CHECK(draw(bar, 16, 1)[0] == "██████████ 100% ");
    // a full bar starts again from nothing
    CHECK(test::press(bar, Event::Return));
    CHECK(bar->percent == 0);

    const Theme a = ascii();
    const auto plain = std::make_shared<Progress>(a, clock.reader());
    plain->width = 16;
    plain->percent = 20;
    CHECK(draw(plain, 16, 1)[0] == "##--------  20% ");
  }

  TEST_CASE("spinner: it turns one frame every tenth of a second") {
    const Theme t = dark();
    Clock clock;
    const auto spinner = std::make_shared<Spinner>(t, clock.reader());
    spinner->label = "Stopped";
    const ftxui::Screen still = screen_of(spinner, 10, 1);
    CHECK(test::rows(still)[0] == "⠋ Stopped ");
    CHECK(still.CellAt(0, 0).foreground_color == t.p.text_muted);

    CHECK(test::press(spinner, Event::Return));
    CHECK(spinner->turning());
    spinner->label = "Working…";
    clock.now += 250ms;
    CHECK(spinner->frame() == 2);
    const ftxui::Screen turning = screen_of(spinner, 10, 1);
    CHECK(test::rows(turning)[0] == "⠹ Working…");
    CHECK(turning.CellAt(0, 0).foreground_color == t.p.accent);
    clock.now += 1s;
    CHECK(draw(spinner, 10, 1)[0] == "⠹ Working…");  // twelve frames later: round again

    CHECK(test::press(spinner, Event::Character(' ')));
    CHECK_FALSE(spinner->turning());
    CHECK_FALSE(test::press(spinner, Event::ArrowLeft));

    const Theme a = ascii();
    const auto plain = std::make_shared<Spinner>(a, clock.reader());
    plain->label = "Working...";
    static_cast<void>(test::press(plain, Event::Return));
    clock.now += 100ms;
    CHECK(draw(plain, 12, 1)[0] == "/ Working...");
  }

  TEST_CASE("toast: a small box in the colour of what it tells, which goes away by itself") {
    const Theme t = dark();
    const auto now = std::chrono::steady_clock::now();
    const Toast saved{"Saved", ToastKind::Success, now};
    const ftxui::Screen screen =
        test::render(ftxui::vbox({ftxui::hbox({toast(saved, t, 30), ftxui::filler()}), ftxui::filler()}), 12, 4);
    CHECK(test::rows(screen) == Rows{"┌───────┐   ", "│ Saved │   ", "└───────┘   ", "            "});
    CHECK(screen.CellAt(0, 0).foreground_color == t.p.success);
    CHECK(screen.CellAt(2, 1).background_color == t.p.surface);
    CHECK_FALSE(saved.expired(now + 2900ms));
    CHECK(saved.expired(now + Toast::kLife));

    // a long text wraps, and an error is in the danger colour
    const Toast failed{"The settings could not be saved: the disk is full", ToastKind::Danger, now};
    const ftxui::Screen wide = test::render(ftxui::hbox({toast(failed, t, 30), ftxui::filler()}), 32, 4);
    CHECK(test::rows(wide)[1] == "│ The settings could not be │   ");
    CHECK(test::rows(wide)[2] == "│ saved: the disk is full   │   ");
    CHECK(wide.CellAt(0, 0).foreground_color == t.p.danger);
  }

  TEST_CASE("radio buttons: the chosen option is marked and the arrows change it") {
    const Theme t = dark();
    std::vector<int> changes;
    const auto row = std::make_shared<RadioRow>(t, [&](int option) { changes.push_back(option); });
    row->options = {"System", "Dark", "Light"};
    row->selected = 1;
    const ftxui::Screen screen = screen_of(row, 36, 1);
    CHECK(test::rows(screen)[0] == "( ) System   (•) Dark   ( ) Light   ");
    CHECK(row->width() == 33);
    CHECK(screen.CellAt(14, 0).foreground_color == t.p.accent);
    CHECK(screen.CellAt(14, 0).bold);
    CHECK(screen.CellAt(1, 0).foreground_color == t.p.text);

    CHECK(test::press(row, Event::ArrowRight));
    CHECK(row->selected == 2);
    CHECK(test::press(row, Event::ArrowRight));  // the last option stays chosen
    CHECK(test::press(row, Event::ArrowLeft));
    CHECK(test::press(row, Event::Character('h')));
    CHECK(row->selected == 0);
    CHECK(test::press(row, Event::Return));
    CHECK(test::press(row, Event::Character(' ')));
    CHECK(test::press(row, Event::Return));  // after the last option, the first
    CHECK(row->selected == 0);
    CHECK(changes == std::vector<int>{2, 1, 0, 1, 2, 0});
    CHECK_FALSE(test::press(row, Event::ArrowUp));

    // a click chooses the option under it
    static_cast<void>(draw(row, 36, 1));
    CHECK(test::press(row, test::click_at(26, 0)));
    CHECK(row->selected == 2);
    CHECK(changes.back() == 2);

    // two columns apart, and a star in ASCII
    const Theme a = ascii();
    const auto plain = std::make_shared<RadioRow>(a, [](int) {});
    plain->options = {"Unicode", "ASCII"};
    plain->gap = 2;
    CHECK(draw(plain, 22, 1)[0] == "(*) Unicode  ( ) ASCII");
    CHECK(plain->width() == 22);
  }

  TEST_CASE("dropdown list: the box shows the value, opens on Enter, and the keys choose") {
    const Theme t = dark();
    std::vector<int> chosen;
    const auto select = std::make_shared<Select>(t, [&](int option) { chosen.push_back(option); });
    select->options = {"System", "English", "Français"};
    select->selected = 1;
    CHECK(draw(select, 26, 4) == Rows{"[ English              ▾ ]", "                          ",
                                     "                          ", "                          "});

    // closed, ← → choose the value before or after
    CHECK(test::press(select, Event::ArrowRight));
    CHECK(test::press(select, Event::ArrowLeft));
    CHECK(chosen == std::vector<int>{2, 0});
    CHECK_FALSE(test::press(select, Event::ArrowUp));
    CHECK_FALSE(test::press(select, Event::ArrowDown));
    CHECK_FALSE(select->open());

    // Enter opens the list under the box, the pointer on the value shown
    CHECK(test::press(select, Event::Return));
    CHECK(select->open());
    const ftxui::Screen screen = screen_of(select, 26, 4);
    CHECK(test::rows(screen) == Rows{"[ English              ▾ ]", "    System                ",
                                     "  ▸ English               ", "    Français              "});
    CHECK(screen.CellAt(4, 2).background_color == t.p.accent);
    CHECK(screen.CellAt(4, 1).background_color == t.p.surface);

    // open, ↑ ↓ move the pointer and stay in the list; Enter chooses and closes
    CHECK(test::press(select, Event::ArrowDown));
    CHECK(test::press(select, Event::ArrowDown));
    CHECK(test::press(select, Event::ArrowRight));
    CHECK(chosen.size() == 2);
    CHECK(test::press(select, Event::Return));
    CHECK(chosen.back() == 2);
    CHECK_FALSE(select->open());

    // Esc closes without choosing
    CHECK(test::press(select, Event::Character(' ')));
    CHECK(test::press(select, Event::ArrowUp));
    CHECK(test::press(select, Event::Escape));
    CHECK_FALSE(select->open());
    CHECK(chosen.size() == 3);
    CHECK_FALSE(test::press(select, Event::Escape));

    // a click on the box opens the list, a click on a value chooses it
    static_cast<void>(draw(select, 26, 4));
    CHECK(test::press(select, test::click_at(3, 0)));
    CHECK(select->open());
    static_cast<void>(draw(select, 26, 4));
    CHECK(test::press(select, test::click_at(6, 1)));
    CHECK(chosen.back() == 0);
    CHECK_FALSE(select->open());

    // the list closes by itself when the focus leaves
    CHECK(test::press(select, Event::Return));
    const auto holder = ftxui::Container::Vertical({select, other()});
    static_cast<void>(test::press(holder, Event::Tab));
    static_cast<void>(draw(holder, 26, 5));
    CHECK_FALSE(select->open());

    const Theme a = ascii();
    const auto plain = std::make_shared<Select>(a, [](int) {});
    plain->options = {"English"};
    CHECK(draw(plain, 26, 1)[0] == "[ English              v ]");
  }
}
