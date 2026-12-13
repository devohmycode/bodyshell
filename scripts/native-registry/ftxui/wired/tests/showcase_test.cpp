// Every component of the registry, drawn on FTXUI's screen in memory as the base item's docs set them up: the base
// components with Unicode and with ASCII symbols, the agent components in English and in French, and the demo agent
// playing into a conversation. No test looks at a real terminal.
#define DOCTEST_CONFIG_IMPLEMENT_WITH_MAIN
#include <doctest/doctest.h>

#include <chrono>
#include <memory>
#include <optional>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

#include <ftxui/dom/elements.hpp>
#include <ftxui/screen/screen.hpp>
#include <ftxui/screen/string.hpp>

#include "agent/approval.hpp"
#include "agent/code_block.hpp"
#include "agent/composer.hpp"
#include "agent/conversation.hpp"
#include "agent/demo.hpp"
#include "agent/diff.hpp"
#include "agent/events.hpp"
#include "agent/message.hpp"
#include "agent/plan.hpp"
#include "agent/reasoning.hpp"
#include "agent/rows.hpp"
#include "agent/status_line.hpp"
#include "agent/streaming.hpp"
#include "agent/tool_call.hpp"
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
#include "i18n/i18n.hpp"
#include "theme/theme.hpp"

namespace {

using namespace std::chrono_literals;
using app::ColorDepth;
using app::Theme;
using app::i18n::Lang;
namespace agent = app::agent;
namespace event = app::agent::event;
namespace ui = app::components;

/// Each row of what an element draws on a screen of `width` × `height`, as text.
std::string drawn(const ftxui::Element& element, int width, int height) {
  ftxui::Screen screen(width, height);
  ftxui::Render(screen, element);
  std::string out;
  for (int y = 0; y < height; ++y) {
    bool second_half = false;
    for (int x = 0; x < width; ++x) {
      if (std::exchange(second_half, false)) {
        continue;  // the second cell of a wide character
      }
      const std::string& character = screen.CellAt(x, y).character;
      out += character.empty() ? " " : character;
      second_half = ftxui::string_width(character) == 2;
    }
    out += '\n';
  }
  return out;
}

bool has(std::string_view drawing, std::string_view text) {
  return drawing.find(text) != std::string_view::npos;
}

bool is_ascii(std::string_view drawing) {
  for (const char c : drawing) {
    if (static_cast<unsigned char>(c) >= 0x80) {
      return false;
    }
  }
  return true;
}

/// A clock that stands still.
std::chrono::steady_clock::time_point now() {
  static const auto start = std::chrono::steady_clock::now();
  return start;
}

/// Every base component, drawn one under the other.
std::string base_components(const Theme& t) {
  const auto button = std::make_shared<ui::Button>(t, [] {});
  button->label = "Restore";
  const auto checkbox = std::make_shared<ui::Checkbox>(t);
  checkbox->label = "Weekly summary";
  checkbox->checked = true;
  const auto dialog = std::make_shared<ui::Dialog>(
      t, ui::Dialog::Texts{.title = "Delete it?", .message = "It cannot be undone.", .confirm = "Delete", .cancel = "Cancel"},
      true, [](bool) {});
  const auto list = std::make_shared<ui::SelectList>(t, [](int) {});
  list->title = "Folders";
  list->items = {"Inbox", "Drafts"};
  const auto progress = std::make_shared<ui::Progress>(t, now);
  progress->percent = 50;
  progress->width = 20;
  const auto radio = std::make_shared<ui::RadioRow>(t, [](int) {});
  radio->options = {"System", "Dark", "Light"};
  radio->selected = 1;
  const auto select = std::make_shared<ui::Select>(t, [](int) {});
  select->options = {"English", "French"};
  const auto spinner = std::make_shared<ui::Spinner>(t, now);
  spinner->label = "Working";
  const auto table = std::make_shared<ui::DataTable>(t);
  table->title = "Files";
  table->header = {"Name", "Size"};
  table->rows = {{"notes.txt", "2 KB"}};
  const auto tabs = std::make_shared<ui::TabBar>(t);
  tabs->titles = {"General", "Display"};
  const auto field = std::make_shared<ui::TextField>(t, [] {});
  field->title = "Name";
  field->placeholder = "Your name";
  const ftxui::Element page = ftxui::vbox({
      ftxui::hbox({button->Render(), ftxui::filler()}),
      checkbox->Render(),
      dialog->Render(),
      list->Render(),
      progress->Render(),
      radio->Render(),
      select->Render(),
      spinner->Render(),
      table->Render(),
      tabs->Render(),
      field->Render(),
      ui::toast({.text = "Saved"}, t, 30),
  });
  return drawn(page, 70, 60);
}

/// A conversation with a turn of each kind of block, and a tool call waiting for an answer.
agent::Conversation sample() {
  agent::Conversation c("demo-model", 200'000);
  c.apply(event::Message{agent::Who::You, "Rename the type."}, 0ms);
  c.apply(event::Message{agent::Who::Assistant, ""}, 100ms);
  c.apply(event::Reasoning{"Where is it used?"}, 200ms);
  c.apply(event::ReasoningEnd{}, 4200ms);
  c.apply(event::Plan{{{"Find it", agent::State::Done}, {"Rename it", agent::State::Running}}}, 4300ms);
  c.apply(event::Text{"Here it is:\n```cpp\nint total = 0;\n```\n"}, 4400ms);
  c.apply(event::ToolStart{"t1", "edit", "src/total.cpp", "{}"}, 4500ms);
  c.apply(event::ToolEnd{"t1", agent::State::Done,
                         agent::Output{agent::Diff{"src/total.cpp", {{agent::Change::Removed, 1, "int sum = 0;"},
                                                                    {agent::Change::Added, 1, "int total = 0;"}}}},
                         300ms},
          4800ms);
  c.apply(event::ToolStart{"t2", "shell", "run the tests", ""}, 4900ms);
  c.apply(event::Approval{"t2", "shell", "the project's folder", agent::Risk::Medium}, 5000ms);
  c.apply(event::Usage{12'400, 200'000}, 5000ms);
  return c;
}

/// The agent components in a language, one under the other.
std::string agent_components(const Theme& t, Lang lang) {
  const agent::Ctx ctx{.t = t, .lang = lang, .width = 70, .now = 6000ms};
  const agent::Conversation c = sample();
  agent::Rows rows;
  const auto add = [&rows](const agent::Rows& more) { rows.insert(rows.end(), more.begin(), more.end()); };
  add(agent::conversation::rows(c, ctx));
  add(agent::approval::rows("shell", agent::Approval{"the project's folder", agent::Risk::High}, 0, ctx));
  add(agent::code_block::rows(agent::Code{"cpp", {"int total = 0;"}}, 0, true, ctx));
  add(agent::diff::rows(agent::Diff{"src/total.cpp", {{agent::Change::Added, 1, "int total = 0;"}}}, 0, true, ctx));
  add(agent::plan::rows({{"Find it", agent::State::Done}, {"Rename it", agent::State::Cancelled}}, 0, ctx));
  add(agent::reasoning::rows(agent::ReasoningBlock{"Where is it used?", 0ms, 4000ms, false}, 0, 0, ctx));
  add(agent::streaming::rows("It is renamed", true, 0, ctx));
  agent::ToolCall call;
  call.id = "t3";
  call.name = "shell";
  call.summary = "run the tests";
  call.state = agent::State::Done;
  call.duration = 1200ms;
  call.output = agent::Output{std::string("12 passed")};
  call.answer = agent::Answer::Once;
  add(agent::tool_call::rows(call, 0, 0, ctx));
  int fold = 0;
  add(agent::message::rows(agent::Turn{agent::Who::You, {agent::TextBlock{"Thanks."}}}, fold, ctx));
  rows.push_back(agent::status_line::line(c, t, lang));

  agent::conversation::View view;
  view.follow = false;
  view.unseen = true;
  agent::Composer composer;
  const ftxui::Element page = ftxui::vbox({
      agent::element(rows),
      view.element(agent::conversation::rows(c, ctx), 4, ctx, std::nullopt),
      composer.element(t, 60, 1, true, std::nullopt, lang == Lang::Fr ? "Écrivez un message" : "Write a message"),
  });
  return drawn(page, 70, 120);
}

}  // namespace

TEST_SUITE("showcase") {
  TEST_CASE("the base components draw in Unicode, and in ASCII with nothing else") {
    const std::string unicode = base_components(Theme(true, ColorDepth::TrueColor, false));
    for (const std::string_view text : {"[ Restore ]", "[✓] Weekly summary", "Delete it?", "▸ Inbox", "50%", "(•) Dark",
                                        "English", "Working", "notes.txt", "Display", "Your name", "Saved"}) {
      CHECK_MESSAGE(has(unicode, text), text << " is not in\n" << unicode);
    }
    const std::string ascii = base_components(Theme(false, ColorDepth::Ansi16, true));
    CHECK_MESSAGE(is_ascii(ascii), ascii);
    CHECK(has(ascii, "[x] Weekly summary"));
    CHECK(has(ascii, "(*) Dark"));
  }

  TEST_CASE("the agent components draw in English and in French") {
    const Theme t(true, ColorDepth::TrueColor, false);
    const std::string en = agent_components(t, Lang::En);
    for (const std::string_view text : {"You", "Assistant", "Thought for", "Plan 1/2", "Allow shell?", "high risk",
                                        "Allow once", "+1 -1", "allowed once", "demo-model", "↓ new", "Write a message",
                                        "int total = 0;", "▍"}) {
      CHECK_MESSAGE(has(en, text), text << " is not in\n" << en);
    }
    const std::string fr = agent_components(t, Lang::Fr);
    for (const std::string_view text : {"Vous", "A réfléchi", "Autoriser shell ?", "risque élevé", "Autoriser une fois",
                                        "autorisé une fois", "↓ nouveau", "Écrivez un message"}) {
      CHECK_MESSAGE(has(fr, text), text << " is not in\n" << fr);
    }
    CHECK(agent::status_line::activity(agent::Activity::Ready, t, Lang::Fr) == "prêt");
    CHECK(app::i18n::name(Lang::Fr) == "Français");
  }

  TEST_CASE("the agent components draw in ASCII with ASCII symbols") {
    const std::string ascii = agent_components(Theme(true, ColorDepth::NoColor, true), Lang::En);
    CHECK_MESSAGE(is_ascii(ascii), ascii);
    CHECK(has(ascii, "v new"));
  }

  TEST_CASE("the demo agent plays its sample exchange into a conversation") {
    agent::demo::Demo demo;
    agent::Conversation conversation(std::string(agent::demo::kModel), agent::demo::kLimit);
    conversation.apply(event::Message{agent::Who::You, "Rename it."}, 0ms);
    demo.send("Rename it.", 0ms);
    for (const auto& [at, arrived] : demo.poll(60s)) {
      conversation.apply(arrived, at);
    }
    const agent::ToolCall* waiting = conversation.pending();
    REQUIRE(waiting != nullptr);
    demo.answer(waiting->id, agent::Answer::Once, 60s);
    conversation.answer(waiting->id, agent::Answer::Once, 60s);
    for (const auto& [at, arrived] : demo.poll(200s)) {
      conversation.apply(arrived, at);
    }
    CHECK_FALSE(demo.busy());
    CHECK(conversation.activity == agent::Activity::Ready);
    const Theme t(true, ColorDepth::TrueColor, false);
    const agent::Ctx ctx{.t = t, .lang = Lang::En, .width = 80, .now = 200s};
    CHECK(has(drawn(agent::element(agent::conversation::rows(conversation, ctx)), 80, 200), "allowed once"));
  }
}
