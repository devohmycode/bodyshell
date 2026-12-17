// The Agent page (module `agents`), drawn in the shell on FTXUI's screen in memory: the drawings of
// docs/tui-agent.md at 80 × 24 and 120 × 40, the composer at the bottom at 60 × 20, a path by keyboard on the demo
// played by a clock the test moves, Esc, Deny, Always allow, the conversation following the latest line, the mouse,
// and the labels in French.

#include <doctest/doctest.h>

#include <chrono>
#include <cstddef>
#include <functional>
#include <optional>
#include <string>
#include <string_view>
#include <utility>
#include <variant>
#include <vector>

#include <ftxui/component/event.hpp>
#include <ftxui/screen/string.hpp>

#include "pages/agent.hpp"
#include "settings.hpp"
#include "shell.hpp"
#include "support.hpp"

namespace {

using namespace std::chrono_literals;
using app::AgentPage;
using app::Focus;
using app::PageId;
using app::agent::Activity;
using app::agent::Answer;
using app::agent::Block;
using app::agent::State;
using app::agent::TextBlock;
using app::agent::ToolCall;
using app::settings::LanguageChoice;
using app::settings::Settings;
using ftxui::Event;
using test::App;
using test::Rows;
using Part = AgentPage::Part;

/// The shell on the Agent page, in a language.
App on_agent(LanguageChoice language = LanguageChoice::En) {
  Settings settings;
  settings.language = language;
  App a(settings);
  a.press({a.key_of(PageId::Agent)});
  return a;
}

AgentPage& page(const App& a) {
  return a->agent();
}

void send_message(App& a, std::string_view text) {
  a.type(text);
  a.press({Event::Return});
}

/// Lets the clock run a tenth of a second at a time, the shell drawn after each, until `done`.
void run_until(App& a, const std::function<bool(const App&)>& done) {
  for (int i = 0; i < 3000; ++i) {
    if (done(a)) {
      return;
    }
    a.advance(100ms);
    static_cast<void>(a.draw());
  }
  FAIL("it never came");
}

bool asking(const App& a) {
  return page(a).conversation.pending() != nullptr;
}

bool ready(const App& a) {
  return page(a).conversation.activity == Activity::Ready;
}

/// The columns of a row from `from` on.
std::string columns(std::string_view row, int from) {
  std::string out;
  int column = 0;
  for (const std::string& glyph : ftxui::Utf8ToGlyphs(row)) {
    if (glyph.empty()) {
      continue;
    }
    if (column >= from) {
      out += glyph;
    }
    column += ftxui::string_width(glyph);
  }
  return out;
}

/// The content area of a screen: rows `first` to `last`, columns `from` on, one per line.
std::string content(const Rows& s, std::size_t first, std::size_t last, int from) {
  std::string out;
  for (std::size_t i = first; i <= last; ++i) {
    out += columns(s[i], from) + "\n";
  }
  return out;
}

/// The content area of the drawing at 80 × 24 in docs/tui-agent.md (columns 20 to 79, rows 1 to 22).
const char* const kAt80 =
    "┌──────────────────────────────────────────────────────────┐\n"
    "│ You                                                      │\n"
    "│   Rename the settings module and update its tests.       │\n"
    "│                                                          │\n"
    "│ Assistant                                                │\n"
    "│   ▸ Thought for 4 s                                      │\n"
    "│   I'll rename the module, then run the tests.            │\n"
    "│   Plan 1/3                                               │\n"
    "│     ✓ Read the module                                    │\n"
    "│     ● Rename it                                          │\n"
    "│     ○ Run the tests                                      │\n"
    "│   ✓ read_file  src/settings.rs                     0.2 s │\n"
    "│   ┌ Allow edit_file? ───────────────────── low risk ─┐   │\n"
    "│   │ src/settings.rs  +1 -1                           │   │\n"
    "│   │ [ Allow once ]  [ Always allow ]  [ Deny ]       │   │\n"
    "│   └──────────────────────────────────────────────────┘   │\n"
    "│                                                          │\n"
    "│                                                          │\n"
    "│  Steps 1/3 ───────────────────────────────────────────── │\n"
    "│ > Waiting for your answer…                               │\n"
    "│   demo-model · 12.4k / 200k (6%) · waiting for approval  │\n"
    "└──────────────────────────────────────────────────────────┘\n";

/// The content area of the drawing at 120 × 40 in docs/tui-agent.md (columns 26 to 119, rows 1 to 38).
const char* const kAt120 =
    "┌────────────────────────────────────────────────────────────────────────────────────────────┐\n"
    "│ You                                                                                        │\n"
    "│   Rename the settings module and update its tests.                                         │\n"
    "│                                                                                            │\n"
    "│ Assistant                                                                                  │\n"
    "│   ▾ Thought for 4 s                                                                        │\n"
    "│     The field is read in two places, and one test names it.                                │\n"
    "│   I'll rename the module, then run the tests.                                              │\n"
    "│   Plan 3/3                                                                                 │\n"
    "│     ✓ Read the module                                                                      │\n"
    "│     ✓ Rename it                                                                            │\n"
    "│     ✓ Run the tests                                                                        │\n"
    "│   ✓ read_file  src/settings.rs                                                       0.2 s │\n"
    "│   ✓ edit_file  src/settings.rs  +1 -1                                 allowed once · 0.1 s │\n"
    "│       src/settings.rs                                                                      │\n"
    "│       12   pub struct Settings {                                                           │\n"
    "│       13 -     pub theme: String,                                                          │\n"
    "│       13 +     pub theme: Theme,                                                           │\n"
    "│       14       pub language: String,                                                       │\n"
    "│   ✓ run_tests  cargo test                                                            3.4 s │\n"
    "│   Done: `Settings.theme` is now a `Theme`, and the 12 tests pass.                          │\n"
    "│                                                                                            │\n"
    "│ You                                                                                        │\n"
    "│   Show me the new type.                                                                    │\n"
    "│                                                                                            │\n"
    "│ Assistant                                                                                  │\n"
    "│   It is an enum with the three choices of the Appearance page:                             │\n"
    "│     rust                                                                                   │\n"
    "│     1  pub enum Theme {                                                                    │\n"
    "│     2      System,                                                                         │\n"
    "│     3      Dark,                                                                           │\n"
    "│     4      Light▍                                                                          │\n"
    "│                                                                                            │\n"
    "│                                                                                            │\n"
    "│ ────────────────────────────────────────────────────────────────────────────────────────── │\n"
    "│ >                                                                                          │\n"
    "│   demo-model · 18.2k / 200k (9%) · writing…                                                │\n"
    "└────────────────────────────────────────────────────────────────────────────────────────────┘\n";

/// The answers given to the calls of a tool, in order.
std::vector<std::optional<Answer>> answers_of(const App& a, std::string_view tool) {
  std::vector<std::optional<Answer>> out;
  for (const auto& turn : page(a).conversation.turns) {
    for (const Block& block : turn.blocks) {
      if (const auto* call = std::get_if<ToolCall>(&block); call != nullptr && call->name == tool) {
        out.push_back(call->answer);
      }
    }
  }
  return out;
}

}  // namespace

TEST_SUITE("agent_page") {
  TEST_CASE("actions preserve the draft and selection through background updates") {
    for (const int width : {80, 120}) {
      const int height = width == 80 ? 24 : 40;
      for (const auto language : {LanguageChoice::En, LanguageChoice::Fr}) {
        const bool en = language == LanguageChoice::En;
        Settings settings;
        settings.language = language;
        auto env = test::plain_env();
        env.depth = app::ColorDepth::NoColor;
        App a(settings, env);
        a.press({a.key_of(PageId::Agent)});
        a.draw(width, height);
        a.type("draft");
        a.press({Event::CtrlP, Event::Character('q'), Event::Escape});
        CHECK(page(a).composer.text == "draft");
        CHECK(page(a).part == Part::Composer);
        a.press({Event::Return, Event::CtrlP});
        a.type(en ? "Simulate" : "Simuler");
        a.press({Event::Return});
        CHECK(page(a).conversation.activity == Activity::Error);
        a.press({Event::CtrlP});
        a.type(en ? "Retry" : "essayer");
        a.press({Event::Return});
        CHECK(page(a).conversation.activity == Activity::Thinking);
        a.press({Event::Escape, Event::CtrlP});
        a.type(en ? "Resume" : "Reprendre");
        a.press({Event::Return, Event::CtrlP, Event::ArrowDown});
        const auto before = test::joined(a.draw(width, height));
        const auto selected = before.find("> ");
        REQUIRE(selected != std::string::npos);
        const auto label = before.substr(selected, 6);
        a.advance(30s);
        const auto after = test::joined(a.draw(width, height));
        CHECK(after.find(label) != std::string::npos);
        CHECK(after.find(en ? "Target changed" : "Cible modifiée") != std::string::npos);
        a.press({Event::Return});
        CHECK(test::joined(a.draw(width, height)).find("Actions") != std::string::npos);
        a.press({Event::Escape});
        REQUIRE(asking(a));
        const auto progress = test::joined(a.draw(width, height));
        CHECK(progress.find(en ? "Steps 1/3" : "Étapes 1/3") != std::string::npos);
        a.press({Event::CtrlP});
        a.type(en ? "Deny" : "Refuser");
        a.press({Event::Return});
        CHECK_FALSE(asking(a));
      }
    }
  }

  TEST_CASE("the page comes second and opens with the composer focused") {
    App a = on_agent();
    CHECK(a->pages()[1]->id() == PageId::Agent);
    CHECK(a->page().id() == PageId::Agent);
    CHECK(a->focus() == Focus::Content);
    CHECK(page(a).part == Part::Composer);
    const Rows s = a.draw(120, 40);
    CHECK(test::contains(s[4], "│ ▸ Agent"));
    CHECK(test::trimmed(s[39]) ==
          " Ctrl+P Actions  Enter send  Ctrl+O new line  Tab conversation  Esc back  Ctrl+B pane  Ctrl+C quit");
    CHECK(test::contains(s[36], "> Write a message; the demo plays a sample exchange"));
    CHECK(test::contains(s[37], "  demo-model · 0 / 200k (0%) · ready"));
  }

  TEST_CASE("the page at 80 by 24, waiting for an approval, follows the drawing") {
    App a = on_agent();
    send_message(a, "Rename the settings module and update its tests.");
    run_until(a, asking);
    const Rows s = a.draw(80, 24);
    CHECK(test::contains(s[0], "›  Agent"));
    CHECK(test::ends_with(s[0], "dark · English "));
    CHECK(content(s, 1, 22, 20) == kAt80);
    CHECK(test::trimmed(s[23]) == " Ctrl+P Actions  ←→ choose  Enter answer  y once  a always  n deny  ? help");
    // the approval takes the focus
    CHECK(a->focus() == Focus::Content);
    CHECK(page(a).part == Part::Approval);
    // the focused choice is in reverse video
    const int row = test::row_of(s, "[ Allow once ]");
    const ftxui::Screen screen = a.screen(80, 24);
    CHECK(screen.CellAt(test::column_of(s[static_cast<std::size_t>(row)], "[ Allow once ]") + 2, row).inverted);
  }

  TEST_CASE("the page at 120 by 40, while the second answer arrives, follows the drawing") {
    App a = on_agent();
    send_message(a, "Rename the settings module and update its tests.");
    run_until(a, asking);
    a.press({Event::Character('y')});
    run_until(a, ready);
    // unfold the reasoning and the edit
    a.press({Event::Tab, Event::Return, Event::ArrowDown, Event::ArrowDown, Event::Return, Event::Tab});
    send_message(a, "Show me the new type.");
    run_until(a, [](const App& app) {
      const auto& blocks = page(app).conversation.turns.back().blocks;
      const auto* text = blocks.empty() ? nullptr : std::get_if<TextBlock>(&blocks.back());
      return text != nullptr && text->streaming && text->text.ends_with("    Light");
    });
    const Rows s = a.draw(120, 40);
    CHECK(test::contains(s[0], "›  Agent"));
    CHECK(test::ends_with(s[0], "dark · English "));
    CHECK(content(s, 1, 38, 26) == kAt120);
    CHECK(test::trimmed(s[39]) == " Ctrl+P Actions  Esc stop  Tab conversation  PgUp PgDn scroll  Ctrl+B pane  ? help");
  }

  TEST_CASE("the page at 60 by 20 keeps the composer at the bottom") {
    App a = on_agent();
    send_message(a, "Rename the settings module and update its tests.");
    run_until(a, asking);
    const Rows s = a.draw(60, 20);
    INFO(test::joined(s));
    CHECK(test::starts_with(s[15], "│  Steps 1/3 ─"));
    CHECK(test::ends_with(s[15], "─ │"));
    CHECK(test::starts_with(s[16], "│ > Waiting for your answer…"));
    CHECK(test::starts_with(s[17], "│   demo-model · 12.4k / 200k (6%) · waiting for approval"));
    // the approval, at the bottom of the conversation, is in view
    CHECK(test::contains(s[13], "[ Allow once ]"));
    CHECK(test::contains(s[14], "└──"));
    for (const std::string& row : s) {
      CHECK(ftxui::string_width(row) == 60);
    }
  }

  TEST_CASE("a path by keyboard: send, let the demo play, answer y, the turn ends") {
    App a = on_agent();
    send_message(a, "Rename the settings module and update its tests.");
    CHECK(page(a).composer.text.empty());  // the message went
    CHECK(page(a).conversation.activity == Activity::Thinking);
    // the composer takes no text while the agent answers
    a.type("x");
    CHECK(page(a).composer.text.empty());
    CHECK(a->tick());  // the shell draws again soon while the answer comes
    run_until(a, asking);
    CHECK(page(a).part == Part::Approval);
    CHECK_FALSE(a->tick());  // nothing moves while the approval waits
    a.press({Event::Character('y')});
    CHECK(page(a).part == Part::Composer);  // the focus goes back to the composer
    run_until(a, ready);
    const std::string s = test::joined(a.draw(100, 40));
    INFO(s);
    CHECK(test::contains(s, "edit_file  src/settings.rs  +1 -1"));
    CHECK(test::contains(s, "allowed once · 0.1 s"));
    CHECK(test::contains(s, "Done: `Settings.theme` is now a `Theme`, and the 12 tests pass."));
    CHECK(test::contains(s, "· ready"));
    a.type("q?1");
    CHECK(page(a).composer.text == "q?1");  // q, ? and the digits are text in the composer
    CHECK_FALSE(a->quit_requested());
    CHECK_FALSE(a->help_open());
    CHECK(a->page().id() == PageId::Agent);
    // from the conversation, they are the shell's keys
    a.press({Event::Tab, Event::Character('?')});
    CHECK(a->help_open());
  }

  TEST_CASE("Esc stops a turn; with none in progress, it goes back to the pane") {
    App a = on_agent();
    send_message(a, "Rename it.");
    run_until(a, [](const App& app) {
      const auto& turns = page(app).conversation.turns;
      return turns.size() == 2 && turns[1].blocks.size() == 1;
    });
    a.press({Event::Escape});
    CHECK(page(a).conversation.activity == Activity::Stopped);
    CHECK_FALSE(page(a).moving());
    CHECK(a->focus() == Focus::Content);  // Esc stopped the answer, it did not leave the page
    CHECK(test::contains(a.draw(80, 24), "· stopped"));
    a.type("x");
    CHECK(page(a).composer.text == "x");  // the composer takes text again
    a.press({Event::Escape});
    CHECK(a->focus() == Focus::Pane);

    // Esc on an approval stops the answer and cancels the call
    App b = on_agent();
    send_message(b, "Rename it.");
    run_until(b, asking);
    b.press({Event::Escape});
    CHECK(page(b).conversation.activity == Activity::Stopped);
    CHECK_FALSE(asking(b));
    CHECK(test::contains(b.draw(80, 24), "– edit_file  src/settings.rs"));
  }

  TEST_CASE("Deny cancels the call and closes the turn") {
    App a = on_agent();
    send_message(a, "Rename it.");
    run_until(a, asking);
    a.press({Event::ArrowRight, Event::ArrowRight, Event::Return});
    run_until(a, ready);
    const std::string s = test::joined(a.draw(80, 24));
    INFO(s);
    CHECK(test::contains(s, "– edit_file  src/settings.rs"));
    CHECK(test::contains(s, "denied"));
    CHECK(test::contains(s, "– Rename it"));
    CHECK(test::contains(s, "Understood: I left src/settings.rs as it was."));
  }

  TEST_CASE("Always allow spares the second question, and Allow once does not") {
    for (const auto& option : {std::pair{'a', false}, std::pair{'y', true}}) {
      const char choice = option.first;
      const bool asks_again = option.second;
      CAPTURE(choice);
      App a = on_agent();
      send_message(a, "Rename it.");
      run_until(a, asking);
      a.press({Event::Character(choice)});
      run_until(a, ready);
      send_message(a, "Show me the new type.");
      bool asked = false;
      for (int i = 0; i < 200; ++i) {
        asked = asked || asking(a);
        if (asked || ready(a)) {
          break;
        }
        a.advance(100ms);
        static_cast<void>(a.draw());
      }
      CHECK(asked == asks_again);
      if (!asks_again) {
        CHECK(test::contains(a.draw(100, 40), "edit_file  src/theme.rs  +2 -0"));
        CHECK(answers_of(a, "edit_file") == std::vector<std::optional<Answer>>{Answer::Always, Answer::Always});
        CHECK(page(a).always.contains("edit_file"));
      }
    }
  }

  TEST_CASE("the conversation follows the latest line, lets go and comes back") {
    App a = on_agent();
    send_message(a, "Rename it.");
    run_until(a, asking);
    a.press({Event::Character('y')});
    run_until(a, ready);
    Rows s = a.draw(60, 20);
    CHECK(test::contains(s[14], "tests pass."));  // the latest line is in view
    CHECK(page(a).view.follow);
    // scrolling up lets go
    a.press({Event::Tab, Event::PageUp});
    CHECK_FALSE(page(a).view.follow);
    a.press({Event::Tab});
    send_message(a, "Show me the new type.");
    CHECK(page(a).view.follow);  // sending follows again
    a.press({Event::PageUp});
    a.advance(1s);
    s = a.draw(60, 20);
    INFO(test::joined(s));
    CHECK(test::contains(s[14], "↓ new"));
    // End, from the conversation, follows again
    a.press({Event::Tab, Event::End});
    CHECK(page(a).view.follow);
    CHECK_FALSE(test::contains(a.draw(60, 20)[14], "↓ new"));
    // the wheel scrolls the conversation
    a.wheel(30, 5, false);
    CHECK_FALSE(page(a).view.follow);
  }

  TEST_CASE("the conversation folds and unfolds its blocks, with the keys and the mouse") {
    App a = on_agent();
    send_message(a, "Rename it.");
    run_until(a, asking);
    a.press({Event::Character('y')});
    run_until(a, ready);
    a.press({Event::Tab, Event::ArrowDown, Event::ArrowDown});
    CHECK(test::contains(a.draw(100, 40)[39], "Enter unfold"));
    a.press({Event::Return});
    const Rows s = a.draw(100, 40);
    INFO(test::joined(s));
    CHECK(test::contains(s, "13 -     pub theme: String,"));
    CHECK(test::contains(s, "13 +     pub theme: Theme,"));
    CHECK(test::contains(s[39], "Enter fold"));
    // a click on the reasoning unfolds it
    const int row = test::row_of(s, "▸ Thought for 4 s");
    REQUIRE(row > 0);
    a.click(40, row);
    CHECK(test::contains(a.draw(100, 40), "▾ Thought for 4 s"));
    CHECK(page(a).selected == 0);
    // a click on the composer gives it the focus
    a.click(40, 36);
    CHECK(page(a).part == Part::Composer);
  }

  TEST_CASE("a click answers the approval") {
    App a = on_agent();
    send_message(a, "Rename it.");
    run_until(a, asking);
    const Rows s = a.draw(80, 24);
    const int row = test::row_of(s, "[ Always allow ]");
    REQUIRE(row > 0);
    a.click(test::column_of(s[static_cast<std::size_t>(row)], "[ Always allow ]") + 3, row);
    CHECK(page(a).always.contains("edit_file"));
    CHECK_FALSE(asking(a));
  }

  TEST_CASE("Ctrl+O and Alt+Enter add a line, and up brings back the last message") {
    App a = on_agent();
    a.type("one");
    a.press({Event::CtrlO, Event::Special("\x1b\r")});
    a.type("two");
    CHECK(page(a).composer.text == "one\n\ntwo");
    const Rows s = a.draw(80, 24);
    INFO(test::joined(s));
    // the composer grows
    CHECK(test::contains(s[17], "────"));
    CHECK(test::contains(s[18], "> one"));
    CHECK(test::contains(s[20], "two"));
    a.press({Event::Return, Event::Escape});
    CHECK(page(a).conversation.activity == Activity::Stopped);
    a.press({Event::ArrowUp});
    CHECK(page(a).composer.text == "one\n\ntwo");
  }

  TEST_CASE("every label of the page shows in French") {
    App a = on_agent(LanguageChoice::Fr);
    send_message(a, "Renomme le module.");
    run_until(a, asking);
    const std::string s = test::joined(a.draw(80, 24));
    INFO(s);
    for (const char* text : {"Vous", "Assistant", "▸ A réfléchi 4 s", "Autoriser edit_file ?", "risque faible",
                             "[ Autoriser une fois ]", "[ Refuser ]", "En attente de votre réponse…",
                             "12,4k / 200k (6 %)", "attend votre accord", "Entrée répondre"}) {
      CHECK_MESSAGE(test::contains(s, text), text << " is on the page");
    }
    a.press({Event::Character('y')});
    run_until(a, ready);
    const std::string done = test::joined(a.draw(100, 40));
    INFO(done);
    CHECK(test::contains(done, "autorisé une fois · 0,1 s"));
    CHECK(test::contains(done, "prêt"));
  }

  TEST_CASE("a running tool shows its state on the status line") {
    App a = on_agent();
    send_message(a, "Rename it.");
    run_until(a, [](const App& app) { return page(app).conversation.activity == Activity::RunningTool; });
    CHECK(test::contains(a.draw(80, 24), "· running a tool…"));
    const Block& last = page(a).conversation.turns[1].blocks.back();
    REQUIRE(std::holds_alternative<ToolCall>(last));
    CHECK(std::get<ToolCall>(last).state == State::Running);
  }
}
