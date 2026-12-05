// The eleven components of the Agent page (module `agents`), each drawn on FTXUI's screen in memory with Unicode and
// with ASCII symbols: plan, diff, code block, streaming text, reasoning, tool call, approval, message, conversation,
// composer and status line.

#include <doctest/doctest.h>

#include <algorithm>
#include <chrono>
#include <optional>
#include <string>
#include <vector>

#include <ftxui/component/event.hpp>

#include "agent/approval.hpp"
#include "agent/code_block.hpp"
#include "agent/composer.hpp"
#include "agent/conversation.hpp"
#include "agent/diff.hpp"
#include "agent/events.hpp"
#include "agent/message.hpp"
#include "agent/plan.hpp"
#include "agent/reasoning.hpp"
#include "agent/rows.hpp"
#include "agent/status_line.hpp"
#include "agent/streaming.hpp"
#include "agent/tool_call.hpp"
#include "support.hpp"
#include "text.hpp"
#include "theme/theme.hpp"

namespace {

using namespace std::chrono_literals;
using app::ColorDepth;
using app::Theme;
using app::agent::Activity;
using app::agent::Answer;
using app::agent::Block;
using app::agent::Change;
using app::agent::Code;
using app::agent::Composer;
using app::agent::Conversation;
using app::agent::Ctx;
using app::agent::Diff;
using app::agent::DiffLine;
using app::agent::Risk;
using app::agent::State;
using app::agent::Task;
using app::agent::ToolCall;
using app::agent::Turn;
using app::agent::Who;
using ftxui::Event;
namespace agent = app::agent;
namespace event = app::agent::event;

Theme unicode() {
  return Theme(true, ColorDepth::TrueColor, false);
}

Theme ascii() {
  return Theme(true, ColorDepth::TrueColor, true);
}

/// The context of a conversation `width` columns wide, nothing focused, at second 10 of the page's clock.
Ctx ctx(const Theme& t, int width) {
  return {.t = t, .lang = app::i18n::Lang::En, .width = width, .now = 10s};
}

/// Rows drawn on a screen `width` columns wide, each without the spaces at its end, one per line.
std::string shown(const agent::Rows& rows, int width) {
  const test::Rows drawn =
      test::drawn(agent::element(rows), width, std::max(1, static_cast<int>(rows.size())));
  std::string out;
  for (const std::string& row : drawn) {
    out += (out.empty() ? "" : "\n") + test::trimmed(row);
  }
  return out;
}

/// The same for an element `width` × `height`.
std::string shown(const ftxui::Element& element, int width, int height) {
  std::string out;
  for (const std::string& row : test::drawn(element, width, height)) {
    out += (out.empty() ? "" : "\n") + test::trimmed(row);
  }
  return out;
}

const agent::Span* span_with(const agent::Row& row, std::string_view text) {
  for (const agent::Span& span : row.spans) {
    if (span.text.find(text) != std::string::npos) {
      return &span;
    }
  }
  return nullptr;
}

ToolCall call(std::string name, std::string summary) {
  ToolCall c;
  c.id = "t1";
  c.name = std::move(name);
  c.summary = std::move(summary);
  c.state = State::Done;
  c.started = 8s;
  c.duration = 200ms;
  return c;
}

Composer typed(std::string_view text) {
  Composer c;
  for (const char ch : text) {
    c.handle(Event::Character(ch));
  }
  return c;
}

}  // namespace

TEST_SUITE("agent_components") {
  TEST_CASE("plan: it counts its tasks and marks each one, in its colour") {
    const std::vector<Task> tasks{{"Read the module", State::Done},
                                  {"Rename it", State::Running},
                                  {"Run the tests", State::Waiting},
                                  {"Ship", State::Failed},
                                  {"Celebrate", State::Cancelled}};
    const Theme t = unicode();
    CHECK(shown(agent::plan::rows(tasks, 2, ctx(t, 40)), 40) ==
          "  Plan 1/5\n    ✓ Read the module\n    ● Rename it\n    ○ Run the tests\n    ✗ Ship\n    – Celebrate");
    const Theme a = ascii();
    CHECK(shown(agent::plan::rows(tasks, 2, ctx(a, 40)), 40) ==
          "  Plan 1/5\n    + Read the module\n    * Rename it\n    o Run the tests\n    x Ship\n    - Celebrate");
    CHECK(agent::plan::mark(State::Done, t).style == t.success());
    CHECK(agent::plan::mark(State::Running, t).style == t.accent());
    CHECK(agent::plan::mark(State::Failed, t).style == t.danger());
    CHECK(agent::plan::mark(State::Waiting, t).style == t.muted());
    CHECK(agent::plan::mark(State::Cancelled, t).style == t.muted());
  }

  TEST_CASE("diff: its path, its counts and its numbered lines, cut at the edge") {
    const Diff diff{"src/settings.rs",
                    {{Change::Same, 12, "pub struct Settings {"},
                     {Change::Removed, 13, "    pub theme: String,"},
                     {Change::Added, 13, "    pub theme: Theme,"},
                     {Change::Same, 14, "    pub language: String, // the language of the interface"}}};
    const Theme t = unicode();
    const agent::Rows rows = agent::diff::rows(diff, 4, true, ctx(t, 44));
    CHECK(shown(rows, 44) ==
          "    src/settings.rs  +1 -1\n"
          "    12   pub struct Settings {\n"
          "    13 -     pub theme: String,\n"
          "    13 +     pub theme: Theme,\n"
          "    14       pub language: String, // the l…");
    CHECK(rows[3].spans[1].style == t.success());
    CHECK(rows[2].spans[1].style == t.danger());
    const ftxui::Screen screen = test::render(agent::element(rows), 44, 5);
    CHECK(screen.CellAt(7, 3).foreground_color == t.p.success);
    const Theme a = ascii();
    const std::string plain = shown(agent::diff::rows(diff, 4, false, ctx(a, 44)), 44);
    CHECK(test::starts_with(plain, "    src/settings.rs\n"));
    CHECK(test::ends_with(plain, "    14       pub language: String, // the..."));
  }

  TEST_CASE("code block: the language above, numbered lines, the mark of a text still arriving") {
    const Code code{"rust", {"pub enum Theme {", "    System,", "    Dark,", "    Light"}};
    const Theme t = unicode();
    CHECK(shown(agent::code_block::rows(code, 4, true, ctx(t, 40)), 40) ==
          "    rust\n    1  pub enum Theme {\n    2      System,\n    3      Dark,\n    4      Light▍");
    const Theme a = ascii();
    CHECK(test::ends_with(shown(agent::code_block::rows(code, 4, true, ctx(a, 40)), 40), "    4      Light_"));
    // a long line is cut at the edge: nothing scrolls sideways
    const Code long_line{"", {"let theme = settings.theme.unwrap_or_default();"}};
    CHECK(shown(agent::code_block::rows(long_line, 4, false, ctx(t, 30)), 30) == "    1  let theme = settings.t…");
    CHECK(shown(agent::code_block::rows(long_line, 4, false, ctx(a, 30)), 30) == "    1  let theme = settings...");
  }

  TEST_CASE("streaming text: it wraps and ends with the mark while it comes") {
    const Theme t = unicode();
    CHECK(shown(agent::streaming::rows("I'll rename the module, then run the tests.", true, 2, ctx(t, 30)), 30) ==
          "  I'll rename the module, then\n  run the tests.▍");
    CHECK(shown(agent::streaming::rows("Done.", false, 2, ctx(t, 30)), 30) == "  Done.");
    const Theme a = ascii();
    CHECK(shown(agent::streaming::rows("Done.", true, 2, ctx(a, 30)), 30) == "  Done._");
  }

  TEST_CASE("streaming text: the code between two fences is a code block") {
    const Theme t = unicode();
    const std::string answer = "It is an enum:\n```rust\npub enum Theme {\n    Light";
    const auto pieces = agent::streaming::pieces(answer);
    REQUIRE(pieces.size() == 2u);
    CHECK(std::get<std::string>(pieces[0]) == "It is an enum:");
    CHECK(std::get<Code>(pieces[1]) == Code{"rust", {"pub enum Theme {", "    Light"}});
    CHECK(shown(agent::streaming::rows(answer, true, 2, ctx(t, 30)), 30) ==
          "  It is an enum:\n    rust\n    1  pub enum Theme {\n    2      Light▍");
    const std::string done = "It is an enum:\n```rust\npub enum Theme {}\n```\nThat is all.";
    CHECK(shown(agent::streaming::rows(done, false, 2, ctx(t, 30)), 30) ==
          "  It is an enum:\n    rust\n    1  pub enum Theme {}\n  That is all.");
    const auto opened = agent::streaming::pieces("```rust\n");
    REQUIRE(opened.size() == 1u);
    CHECK(std::get<Code>(opened[0]) == Code{"rust", {}});
  }

  TEST_CASE("reasoning: it counts the seconds while the model thinks, then folds and unfolds") {
    const std::string text = "The field is read in two places, and one test names it.";
    const Theme t = unicode();
    const agent::ReasoningBlock thinking{text, 7s, std::nullopt, false};
    CHECK(shown(agent::reasoning::rows(thinking, 2, std::nullopt, ctx(t, 40)), 40) == "  Thinking… 3 s");
    const Theme a = ascii();
    CHECK(shown(agent::reasoning::rows(thinking, 2, std::nullopt, ctx(a, 40)), 40) == "  Thinking... 3 s");

    agent::ReasoningBlock thought{text, 0s, agent::Time{4000ms}, false};
    const agent::Rows folded = agent::reasoning::rows(thought, 2, 0, ctx(t, 40));
    CHECK(shown(folded, 40) == "  ▸ Thought for 4 s");
    CHECK(folded[0].fold == 0);
    CHECK(shown(agent::reasoning::rows(thought, 2, 0, ctx(a, 40)), 40) == "  > Thought for 4 s");
    thought.open = true;
    CHECK(shown(agent::reasoning::rows(thought, 2, 0, ctx(t, 40)), 40) ==
          "  ▾ Thought for 4 s\n    The field is read in two places, and\n    one test names it.");
    CHECK(test::starts_with(shown(agent::reasoning::rows(thought, 2, 0, ctx(a, 40)), 40), "  v Thought for 4 s"));

    // the focused block stands out
    Ctx focused = ctx(t, 40);
    focused.selected = 0;
    const agent::Rows rows = agent::reasoning::rows(thought, 2, 0, focused);
    CHECK(rows[0].spans[1].style == agent::over(t.muted(), t.selected(true)));
    CHECK(test::render(agent::element(rows), 40, 3).CellAt(39, 0).background_color == t.p.accent);
  }

  TEST_CASE("tool call: the mark, the tool, its summary and its duration on the right") {
    const Theme t = unicode();
    const ToolCall c = call("read_file", "src/settings.rs");
    CHECK(shown(agent::tool_call::rows(c, 2, std::nullopt, ctx(t, 56)), 56) ==
          "  ✓ read_file  src/settings.rs                     0.2 s");
    const Theme a = ascii();
    CHECK(shown(agent::tool_call::rows(c, 2, std::nullopt, ctx(a, 56)), 56) ==
          "  + read_file  src/settings.rs                     0.2 s");
    // running: the time so far
    ToolCall running = c;
    running.state = State::Running;
    running.duration.reset();
    CHECK(shown(agent::tool_call::rows(running, 2, std::nullopt, ctx(a, 56)), 56) ==
          "  * read_file  src/settings.rs                     2.0 s");
    // a line too long is cut with an ellipsis
    CHECK(shown(agent::tool_call::rows(c, 2, std::nullopt, ctx(t, 30)), 30) == "  ✓ read_file  src/sett… 0.2 s");
  }

  TEST_CASE("tool call: an answered call keeps a note, and a diff its counts") {
    const Theme t = unicode();
    ToolCall c = call("edit_file", "src/settings.rs");
    c.answer = Answer::Once;
    c.output = Diff{"src/settings.rs", {{Change::Removed, 13, "a"}, {Change::Added, 13, "b"}}};
    c.duration = 100ms;
    CHECK(shown(agent::tool_call::rows(c, 2, 1, ctx(t, 90)), 90) ==
          "  ✓ edit_file  src/settings.rs  +1 -1                                 allowed once · 0.1 s");
    c.open = true;
    CHECK(shown(agent::tool_call::rows(c, 2, 1, ctx(t, 90)), 90) ==
          "  ✓ edit_file  src/settings.rs  +1 -1                                 allowed once · 0.1 s\n"
          "      src/settings.rs\n"
          "      13 - a\n"
          "      13 + b");
    const Theme a = ascii();
    CHECK(test::contains(shown(agent::tool_call::rows(c, 2, 1, ctx(a, 90)), 90), "allowed once - 0.1 s\n"));
  }

  TEST_CASE("tool call: an unfolded result stops at twelve lines") {
    const Theme t = unicode();
    std::string result;
    for (int i = 1; i <= 20; ++i) {
      result += "line " + std::to_string(i) + "\n";
    }
    ToolCall c = call("read_file", "src/settings.rs");
    c.args = "path: src/settings.rs";
    c.output = result;
    c.open = true;
    const agent::Rows rows = agent::tool_call::rows(c, 2, 0, ctx(t, 56));
    REQUIRE(rows.size() == 15u);
    CHECK(rows[1].text() == "      path: src/settings.rs");
    CHECK(rows[2].text() == "      line 1");
    CHECK(rows[13].text() == "      line 12");
    CHECK(rows[14].text() == "      … 8 more lines");
    const Theme a = ascii();
    CHECK(agent::tool_call::rows(c, 2, 0, ctx(a, 56))[14].text() == "      ... 8 more lines");
    // code: numbered lines, twelve at most too
    std::vector<std::string> lines;
    for (int i = 1; i <= 13; ++i) {
      lines.push_back("// line " + std::to_string(i));
    }
    c.args.clear();
    c.output = Code{"rust", lines};
    const agent::Rows code = agent::tool_call::rows(c, 2, 0, ctx(t, 56));
    CHECK(code[1].text() == "      rust");
    CHECK(code[2].text() == "       1  // line 1");
    CHECK(code.back().text() == "      … 1 more line");
  }

  TEST_CASE("tool call: a call that waits for an answer is drawn as its approval") {
    const Theme t = unicode();
    ToolCall c = call("edit_file", "src/settings.rs");
    c.state = State::Waiting;
    c.duration.reset();
    c.approval = agent::Approval{"src/settings.rs", Risk::Low};
    CHECK(test::starts_with(shown(agent::tool_call::rows(c, 2, std::nullopt, ctx(t, 56)), 56), "  ┌ Allow edit_file? "));
  }

  TEST_CASE("approval: the tool, what it touches, the risk and three choices") {
    const agent::Approval question{"src/settings.rs  +1 -1", Risk::Low};
    const Theme t = unicode();
    Ctx c = ctx(t, 56);
    c.choice = 0;
    const agent::Rows rows = agent::approval::rows("edit_file", question, 2, c);
    CHECK(shown(rows, 56) ==
          "  ┌ Allow edit_file? ───────────────────── low risk ─┐\n"
          "  │ src/settings.rs  +1 -1                           │\n"
          "  │ [ Allow once ]  [ Always allow ]  [ Deny ]       │\n"
          "  └──────────────────────────────────────────────────┘");
    CHECK(rows[2].choices == std::vector<agent::Choice>{{4, 18, 0}, {20, 36, 1}, {38, 46, 2}});
    const agent::Span* focused = span_with(rows[2], "[ Allow once ]");
    REQUIRE(focused != nullptr);
    CHECK(focused->style.inverted);  // the focused choice is in reverse video
    CHECK_FALSE(span_with(rows[2], "[ Deny ]")->style.inverted);
    CHECK(rows[0].spans[1].style == t.warning());  // the border is in the warning colour
    CHECK(test::render(agent::element(rows), 56, 4).CellAt(2, 3).foreground_color == t.p.warning);
  }

  TEST_CASE("approval: a high risk is in the danger colour, and ASCII draws the card") {
    const Theme a = ascii();
    const agent::Rows rows =
        agent::approval::rows("run_tests", agent::Approval{"src/settings.rs  +1 -1", Risk::High}, 2, ctx(a, 56));
    const std::string lines = shown(rows, 56);
    CHECK(test::starts_with(lines, "  + Allow run_tests? -------------------- high risk -+\n"));
    CHECK(test::ends_with(lines, "\n  +--------------------------------------------------+"));
    const agent::Span* tag = span_with(rows[0], "high risk");
    REQUIRE(tag != nullptr);
    CHECK(tag->style == a.danger());
  }

  TEST_CASE("approval: the choices go on two rows when they do not fit") {
    const Theme t = unicode();
    const agent::Rows rows =
        agent::approval::rows("edit_file", agent::Approval{"src/settings.rs  +1 -1", Risk::Medium}, 2, ctx(t, 40));
    REQUIRE(rows.size() == 5u);
    CHECK(test::contains(rows[2].text(), "[ Allow once ]  [ Always allow ]"));
    CHECK(test::contains(rows[3].text(), "[ Deny ]"));
    CHECK(test::contains(rows[0].text(), "medium risk"));
    CHECK(rows[3].choices == std::vector<agent::Choice>{{4, 12, 2}});
  }

  TEST_CASE("message: a turn names who speaks, then its blocks in order") {
    const Turn turn{Who::Assistant,
                    {agent::ReasoningBlock{"Two places.", 0s, agent::Time{4s}, false},
                     agent::TextBlock{"I'll rename the module.", false},
                     agent::PlanBlock{{{"Read the module", State::Done}}},
                     agent::ErrorBlock{"The model is not reachable."}}};
    const Theme t = unicode();
    int fold = 0;
    const agent::Rows rows = agent::message::rows(turn, fold, ctx(t, 40));
    CHECK(shown(rows, 40) ==
          "Assistant\n  ▸ Thought for 4 s\n  I'll rename the module.\n  Plan 1/1\n    ✓ Read the module\n"
          "  ✗ The model is not reachable.");
    CHECK(fold == 1);  // the reasoning folds
    CHECK(rows[1].fold == 0);
    CHECK(rows[0].spans[0].style == t.bold());
    const Turn you{Who::You, {agent::TextBlock{"Rename it.", false}}};
    const agent::Rows mine = agent::message::rows(you, fold, ctx(t, 40));
    CHECK(shown(mine, 40) == "You\n  Rename it.");
    CHECK(mine[0].spans[0].style == t.accent());
    const Theme a = ascii();
    int again = 0;
    const std::string lines = shown(agent::message::rows(turn, again, ctx(a, 40)), 40);
    CHECK(test::contains(lines, "\n  > Thought for 4 s\n"));
    CHECK(test::contains(lines, "\n    + Read the module\n"));
    CHECK(test::ends_with(lines, "\n  x The model is not reachable."));
  }

  TEST_CASE("conversation: the turns one under the other, a blank row between two") {
    Conversation c("demo-model", 200'000);
    c.apply(event::Message{Who::You, "Question 0"}, 0ms);
    c.apply(event::Message{Who::Assistant, "Answer 0"}, 0ms);
    c.apply(event::Done{}, 0ms);
    const Theme t = unicode();
    CHECK(shown(agent::conversation::rows(c, ctx(t, 30)), 30) == "You\n  Question 0\n\nAssistant\n  Answer 0");
  }

  TEST_CASE("conversation: the view follows, lets go, shows what is new and follows again") {
    const auto conversation = [](int messages) {
      Conversation c("demo-model", 200'000);
      for (int i = 0; i < messages; ++i) {
        c.apply(event::Message{Who::You, "Question " + std::to_string(i)}, 0ms);
        c.apply(event::Message{Who::Assistant, "Answer " + std::to_string(i)}, 0ms);
        c.apply(event::Done{}, 0ms);
      }
      return c;
    };
    agent::conversation::View view;
    const auto draw = [&view](const Conversation& c, const Theme& t) {
      const Ctx context = ctx(t, 30);
      return test::drawn(view.element(agent::conversation::rows(c, context), 5, context, std::nullopt), 30, 5);
    };
    const Theme t = unicode();
    CHECK(test::trimmed(draw(conversation(2), t)[4]) == "  Answer 1");  // it follows the latest line
    view.scroll_by(-3);
    CHECK_FALSE(view.follow);  // scrolling up lets go
    view.arrived();
    test::Rows rows = draw(conversation(3), t);
    CHECK(test::ends_with(test::trimmed(rows[4]), "↓ new"));
    CHECK(test::trimmed(rows[0]) == "Assistant");
    view.end();
    CHECK(test::trimmed(draw(conversation(3), t)[4]) == "  Answer 2");  // End follows again
    CHECK_FALSE(view.unseen);
    // scrolling back to the bottom follows too
    view.page(false);
    view.page(true);
    view.page(true);
    CHECK(view.follow);
    const Theme a = ascii();
    view.scroll_by(-2);
    view.arrived();
    CHECK(test::ends_with(test::trimmed(draw(conversation(3), a)[4]), "v new"));
    // a focused row is brought into view
    view.end();
    static_cast<void>(draw(conversation(3), t));
    view.show(1);
    CHECK(view.scroll == 1);
    CHECK_FALSE(view.follow);
    CHECK(test::trimmed(draw(conversation(3), t)[0]) == "  Question 0");
  }

  TEST_CASE("composer: the prompt and the placeholder while it is empty, or the notice") {
    const Theme t = unicode();
    const Composer c;
    CHECK(shown(c.element(t, 30, 1, false, std::nullopt, "Write a message"), 30, 1) == "> Write a message");
    CHECK(shown(c.element(t, 30, 1, true, "Waiting for your answer…", "Write"), 30, 1) == "> Waiting for your answer…");
    // focused, the cursor is on the placeholder's first letter
    const ftxui::Screen screen = test::render(c.element(t, 30, 1, true, std::nullopt, "Write"), 30, 1);
    CHECK(screen.CellAt(2, 0).inverted);
    CHECK(screen.CellAt(0, 0).foreground_color == t.p.accent);
    const Theme a = ascii();
    CHECK(test::is_ascii(test::drawn(c.element(a, 30, 1, true, "Waiting for your answer...", "Write"), 30, 1)));
  }

  TEST_CASE("composer: letters, q, digits and question marks are text, and lines grow the field") {
    const Theme t = unicode();
    Composer c = typed("q?1");
    CHECK(c.text == "q?1");
    c.new_line();
    c.handle(Event::Character('b'));
    CHECK(c.height(30) == 2);
    CHECK(shown(c.element(t, 12, 2, true, std::nullopt, ""), 12, 2) == "> q?1\n  b");
    for (int i = 0; i < 8; ++i) {
      c.new_line();
    }
    CHECK(c.height(30) == 5);  // it grows to five rows, no more
    const Theme a = ascii();
    CHECK(test::is_ascii(test::drawn(c.element(a, 12, 5, true, std::nullopt, ""), 12, 5)));
  }

  TEST_CASE("composer: a long line wraps, and the keys move and erase") {
    Composer c = typed("abcdefghij");
    CHECK(c.height(8) == 2);  // six columns a row after the prompt
    CHECK(c.handle(Event::Home));
    CHECK(c.handle(Event::Delete));
    CHECK(c.handle(Event::End));
    CHECK(c.handle(Event::Backspace));
    CHECK(c.text == "bcdefghi");
    c.handle(Event::ArrowLeft);
    c.handle(Event::Character("é"));
    CHECK(c.text == "bcdefghéi");
    c.handle(Event::Backspace);
    CHECK(c.text == "bcdefghi");
    CHECK_FALSE(c.handle(Event::ArrowDown));  // not the field's
  }

  TEST_CASE("composer: up brings back the last message sent") {
    Composer c = typed("Rename it.");
    CHECK(c.take() == "Rename it.");
    CHECK(c.empty());
    c.recall();
    CHECK(c.text == "Rename it.");
    CHECK_FALSE(c.handle(Event::CtrlO));  // the page's: it adds a line
  }

  TEST_CASE("status line: the model, the context and the state") {
    const auto with = [](std::uint64_t used, Activity activity) {
      Conversation c("demo-model", 200'000);
      c.used = used;
      c.activity = activity;
      return c;
    };
    const Theme t = unicode();
    const auto line = [](const Conversation& c, const Theme& theme) {
      return agent::status_line::line(c, theme, app::i18n::Lang::En).text();
    };
    CHECK(line(with(12'400, Activity::WaitingApproval), t) == "  demo-model · 12.4k / 200k (6%) · waiting for approval");
    CHECK(line(with(18'200, Activity::Writing), t) == "  demo-model · 18.2k / 200k (9%) · writing…");
    const Theme a = ascii();
    CHECK(line(with(0, Activity::Ready), a) == "  demo-model - 0 / 200k (0%) - ready");
    CHECK(agent::status_line::activity(Activity::RunningTool, a, app::i18n::Lang::En) == "running a tool...");
    CHECK(agent::status_line::line(with(0, Activity::Stopped), t, app::i18n::Lang::Fr).text() ==
          "  demo-model · 0 / 200k (0 %) · arrêté");
    // the meter warns from 80 % and alarms from 95 %
    const auto meter = [&t, &with](std::uint64_t used) {
      return agent::status_line::line(with(used, Activity::Ready), t, app::i18n::Lang::En).spans[3].style;
    };
    CHECK(meter(100'000) == t.muted());
    CHECK(meter(160'000) == t.warning());
    CHECK(meter(190'000) == t.danger());
  }

  TEST_CASE("the marks of the Agent page have ASCII fallbacks") {
    for (const std::string_view mark : {app::kAscii.waiting, app::kAscii.running, app::kAscii.done,
                                        app::kAscii.failed, app::kAscii.cancelled, app::kAscii.caret,
                                        app::kAscii.below}) {
      CHECK(mark.size() == 1u);
      CHECK(static_cast<unsigned char>(mark[0]) < 0x80);
    }
    for (const std::string_view mark : {app::kUnicode.waiting, app::kUnicode.running, app::kUnicode.done,
                                        app::kUnicode.failed, app::kUnicode.cancelled, app::kUnicode.caret,
                                        app::kUnicode.below}) {
      CHECK(app::text::width(mark) == 1);
    }
  }
}
