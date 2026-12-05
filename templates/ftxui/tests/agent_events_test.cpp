// The Agent page's data (module `agents`): each event through the pure function that applies it, with no clock and
// no terminal, and the demo's script played on a clock the test gives.

#include <doctest/doctest.h>

#include <chrono>
#include <string>
#include <variant>

#include "agent/demo.hpp"
#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace {

using namespace std::chrono_literals;
using app::agent::Activity;
using app::agent::Answer;
using app::agent::Block;
using app::agent::Change;
using app::agent::Conversation;
using app::agent::Diff;
using app::agent::DiffLine;
using app::agent::Output;
using app::agent::PlanBlock;
using app::agent::ReasoningBlock;
using app::agent::Risk;
using app::agent::State;
using app::agent::Task;
using app::agent::TextBlock;
using app::agent::Time;
using app::agent::ToolCall;
using app::agent::Who;
using app::i18n::Lang;
namespace event = app::agent::event;

/// A conversation where the person asked something and the assistant started its turn.
Conversation started() {
  Conversation c("demo-model", 200'000);
  c.apply(event::Message{Who::You, "Rename the module."}, 0ms);
  c.apply(event::Message{Who::Assistant, ""}, 500ms);
  return c;
}

event::ToolStart tool_start(const std::string& id) {
  return {id, "edit_file", "src/settings.rs", ""};
}

const Block& last(const Conversation& c) {
  return c.turns.back().blocks.back();
}

const ToolCall& last_call(const Conversation& c) {
  REQUIRE(std::holds_alternative<ToolCall>(last(c)));
  return std::get<ToolCall>(last(c));
}

}  // namespace

TEST_SUITE("agent_events") {
  TEST_CASE("a message starts a turn") {
    const Conversation c = started();
    REQUIRE(c.turns.size() == 2u);
    CHECK(c.turns[0].who == Who::You);
    CHECK(c.turns[0].blocks == std::vector<Block>{TextBlock{"Rename the module.", false}});
    CHECK(c.turns[1].who == Who::Assistant);
    CHECK(c.turns[1].blocks.empty());
    CHECK(c.activity == Activity::Thinking);
    CHECK_FALSE(app::agent::takes_text(c.activity));
  }

  TEST_CASE("the reasoning grows, then folds with how long it took") {
    Conversation c = started();
    c.apply(event::Reasoning{"The field is read "}, 1s);
    c.apply(event::Reasoning{"in two places."}, 3s);
    CHECK(last(c) == Block{ReasoningBlock{"The field is read in two places.", 1s, std::nullopt, false}});
    CHECK_FALSE(app::agent::foldable(last(c)));  // it folds once it ended
    c.apply(event::ReasoningEnd{}, 5s);
    CHECK(last(c) == Block{ReasoningBlock{"The field is read in two places.", 1s, Time{4s}, false}});
    CHECK(c.folds() == 1);
    CHECK_FALSE(c.fold_open(0));
    c.toggle(0);
    CHECK(std::get<ReasoningBlock>(last(c)).open);
    CHECK(c.fold_open(0));
  }

  TEST_CASE("text grows the answer piece by piece") {
    Conversation c = started();
    c.apply(event::Text{"I'll rename "}, 1000ms);
    c.apply(event::Text{"the module."}, 1200ms);
    CHECK(last(c) == Block{TextBlock{"I'll rename the module.", true}});
    CHECK(c.activity == Activity::Writing);
    // another kind of block ends it: the next text is a new block
    c.apply(event::Plan{}, 1300ms);
    c.apply(event::Text{"Done."}, 2000ms);
    CHECK(c.turns[1].blocks[0] == Block{TextBlock{"I'll rename the module.", false}});
    CHECK(last(c) == Block{TextBlock{"Done.", true}});
  }

  TEST_CASE("a plan replaces the plan") {
    Conversation c = started();
    c.apply(event::Plan{{{"Read", State::Running}, {"Rename", State::Waiting}}}, 1s);
    c.apply(event::Plan{{{"Read", State::Done}, {"Rename", State::Running}}}, 2s);
    int plans = 0;
    for (const Block& block : c.turns[1].blocks) {
      if (const auto* plan = std::get_if<PlanBlock>(&block)) {
        ++plans;
        CHECK(plan->tasks == std::vector<Task>{{"Read", State::Done}, {"Rename", State::Running}});
      }
    }
    CHECK(plans == 1);
  }

  TEST_CASE("a tool call starts running and ends with its result") {
    Conversation c = started();
    c.apply(tool_start("t1"), 1s);
    CHECK(last_call(c).state == State::Running);
    CHECK(last_call(c).started == 1s);
    CHECK(c.activity == Activity::RunningTool);
    const Diff diff{"src/settings.rs", {{Change::Added, 3, "x"}}};
    c.apply(event::ToolEnd{"t1", State::Done, Output{diff}, 100ms}, 1100ms);
    CHECK(last_call(c).state == State::Done);
    CHECK(last_call(c).duration == Time{100ms});
    CHECK(last_call(c).output == Output{diff});
    CHECK(app::agent::foldable(last(c)));  // a call with a result folds
    CHECK(c.activity == Activity::Thinking);
  }

  TEST_CASE("an approval makes the agent wait, and the answer lets it go on") {
    Conversation c = started();
    c.apply(tool_start("t2"), 1000ms);
    c.apply(event::Approval{"t2", "edit_file", "src/settings.rs  +1 -1", Risk::Low}, 1100ms);
    CHECK(c.activity == Activity::WaitingApproval);
    REQUIRE(c.pending() != nullptr);
    CHECK(c.pending()->id == "t2");
    CHECK(c.pending()->state == State::Waiting);
    CHECK_FALSE(app::agent::foldable(last(c)));  // a call that asks does not fold
    c.answer("t2", Answer::Once, 4s);
    CHECK(last_call(c).state == State::Running);
    CHECK(last_call(c).answer == Answer::Once);
    CHECK(last_call(c).started == 4s);
    CHECK(c.pending() == nullptr);
    CHECK(c.activity == Activity::RunningTool);
    // an approval with no call before it makes one
    c.apply(event::Approval{"t3", "run_tests", "cargo test", Risk::High}, 5s);
    REQUIRE(c.pending() != nullptr);
    CHECK(c.pending()->name == "run_tests");
    CHECK(c.pending()->summary == "cargo test");
    c.answer("t3", Answer::Deny, 6s);
    CHECK(last_call(c).state == State::Cancelled);
    CHECK(last_call(c).answer == Answer::Deny);
  }

  TEST_CASE("usage moves the context meter") {
    Conversation c = started();
    c.apply(event::Usage{12'400, 200'000}, 1s);
    CHECK(c.used == 12'400u);
    CHECK(c.limit == 200'000u);
  }

  TEST_CASE("done ends the turn and the composer takes text") {
    Conversation c = started();
    c.apply(event::Reasoning{"…"}, 1s);
    c.apply(event::Text{"Done."}, 2s);
    c.apply(event::Done{}, 3s);
    CHECK(c.activity == Activity::Ready);
    CHECK(app::agent::takes_text(c.activity));
    CHECK(last(c) == Block{TextBlock{"Done.", false}});
    // the reasoning ended when the text came
    CHECK(std::get<ReasoningBlock>(c.turns[1].blocks[0]).took == Time{1s});
  }

  TEST_CASE("stopped cancels what runs and ends the turn") {
    Conversation c = started();
    c.apply(event::Plan{{{"Rename", State::Running}}}, 1000ms);
    c.apply(tool_start("t1"), 1500ms);
    c.apply(event::Approval{"t1", "edit_file", "x", Risk::Low}, 1600ms);
    c.apply(event::Stopped{}, 2s);
    CHECK(c.activity == Activity::Stopped);
    CHECK(app::agent::takes_text(c.activity));
    CHECK(c.pending() == nullptr);  // the call that asked is cancelled
    CHECK(last_call(c).state == State::Cancelled);
    CHECK(c.turns[1].blocks[0] == Block{PlanBlock{{{"Rename", State::Cancelled}}}});
  }

  TEST_CASE("an error ends the turn with its message") {
    Conversation c = started();
    c.apply(event::Text{"Let me"}, 1s);
    c.apply(event::Error{"The model is not reachable."}, 2s);
    CHECK(c.activity == Activity::Error);
    CHECK(app::agent::takes_text(c.activity));
    CHECK(last(c) == Block{app::agent::ErrorBlock{"The model is not reachable."}});
    CHECK(c.turns[1].blocks[0] == Block{TextBlock{"Let me", false}});
  }

  TEST_CASE("numbers are short and take the language's separator") {
    CHECK(app::agent::tokens(950, Lang::En) == "950");
    CHECK(app::agent::tokens(12'400, Lang::En) == "12.4k");
    CHECK(app::agent::tokens(200'000, Lang::En) == "200k");
    CHECK(app::agent::tokens(1'500'000, Lang::En) == "1.5M");
    CHECK(app::agent::seconds(3400ms, Lang::En) == "3.4 s");
    CHECK(app::agent::tokens(12'400, Lang::Fr) == "12,4k");
    CHECK(app::agent::tokens(200'000, Lang::Fr) == "200k");
    CHECK(app::agent::seconds(200ms, Lang::Fr) == "0,2 s");
  }

  TEST_CASE("demo: the script plays on the clock and waits for the approval") {
    app::agent::demo::Demo demo;
    demo.send("Rename it.", 1000ms);
    CHECK(demo.busy());
    CHECK(demo.poll(1300ms).empty());  // the first event comes 0.4 s after the message
    auto events = demo.poll(1400ms);
    REQUIRE(events.size() == 1u);
    CHECK(events[0].first == 1400ms);
    CHECK(events[0].second == app::agent::Event{event::Message{Who::Assistant, ""}});
    // everything up to the approval, each event at its own time
    events = demo.poll(60s);
    REQUIRE_FALSE(events.empty());
    const auto* question = std::get_if<event::Approval>(&events.back().second);
    REQUIRE(question != nullptr);
    CHECK(question->id == "t2");
    CHECK(events.back().first == Time{1400 + 300 + 2000 + 2000 + 300 + 200 + 300 + 100 + 200 + 100 + 100 + 300 + 100});
    CHECK(demo.poll(120s).empty());  // it waits for the answer
    demo.answer("t2", Answer::Once, 120s);
    events = demo.poll(200s);
    REQUIRE_FALSE(events.empty());
    CHECK(std::holds_alternative<event::Done>(events.back().second));
    CHECK_FALSE(demo.busy());
  }

  TEST_CASE("demo: Deny closes the turn, the next message plays the shorter exchange, Esc stops it") {
    app::agent::demo::Demo demo;
    demo.send("Rename it.", 0ms);
    static_cast<void>(demo.poll(60s));
    demo.answer("t2", Answer::Deny, 60s);
    const auto events = demo.poll(70s);
    REQUIRE_FALSE(events.empty());
    const auto* cancelled = std::get_if<event::ToolEnd>(&events.front().second);
    REQUIRE(cancelled != nullptr);
    CHECK(cancelled->state == State::Cancelled);
    CHECK(std::holds_alternative<event::Done>(events.back().second));
    // the next message plays the shorter exchange; Esc stops it
    demo.send("Show me the new type.", 80s);
    bool usage = false;
    for (const auto& arrived : demo.poll(81s)) {
      if (const auto* meter = std::get_if<event::Usage>(&arrived.second)) {
        usage = usage || meter->used == 18'200u;
      }
    }
    CHECK(usage);
    demo.stop();
    CHECK_FALSE(demo.busy());
    CHECK(demo.poll(200s).empty());
  }
}
