#include "agent/demo.hpp"

#include <array>

#include "agent/rows.hpp"

namespace app::agent::demo {

using namespace std::chrono_literals;

namespace {

Step step(Time wait, Event event) {
  return {wait, std::move(event)};
}

Event text(std::string piece) {
  return event::Text{std::move(piece)};
}

Event plan(std::array<State, 3> states) {
  constexpr std::array<std::string_view, 3> kTitles{"Read the module", "Rename it", "Run the tests"};
  std::vector<Task> tasks;
  for (std::size_t i = 0; i < kTitles.size(); ++i) {
    tasks.push_back({std::string(kTitles[i]), states[i]});
  }
  return event::Plan{std::move(tasks)};
}

Event start(std::string id, std::string name, std::string summary, std::string args) {
  return event::ToolStart{std::move(id), std::move(name), std::move(summary), std::move(args)};
}

Event ask(std::string id, std::string touches) {
  return event::Approval{std::move(id), "edit_file", std::move(touches), Risk::Low};
}

Event finish(std::string id, State state, std::optional<Output> output, Time duration) {
  return event::ToolEnd{std::move(id), state, std::move(output), duration};
}

Output diff(std::string path, std::vector<DiffLine> lines) {
  return Diff{std::move(path), std::move(lines)};
}

Event usage(std::uint64_t used) {
  return event::Usage{used, kLimit};
}

Event reply() {
  return event::Message{Who::Assistant, ""};
}

constexpr std::string_view kSettings = R"code(use serde::Deserialize;

/// The user's settings.
#[derive(Deserialize)]
pub struct Settings {
    pub theme: String,
    pub language: String,
    pub symbols: String,
    pub pane: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            theme: "system".into(),
            language: "system".into(),
            symbols: "unicode".into(),
            pane: true,
        }
    }
})code";

constexpr std::string_view kTests = R"code(running 12 tests
test settings::tests::the_file_is_read_back ... ok
test settings::tests::a_missing_file_gives_the_defaults ... ok
test settings::tests::the_theme_is_a_theme ... ok
test result: ok. 12 passed; 0 failed)code";

}  // namespace

Script first() {
  constexpr State kWaiting = State::Waiting;
  constexpr State kRunning = State::Running;
  constexpr State kDone = State::Done;
  constexpr State kCancelled = State::Cancelled;
  std::vector<Step> steps;
  steps.push_back(step(400ms, reply()));
  steps.push_back(step(300ms, event::Reasoning{"The field is read in two places, "}));
  steps.push_back(step(2000ms, event::Reasoning{"and one test names it."}));
  steps.push_back(step(2000ms, event::ReasoningEnd{}));
  steps.push_back(step(300ms, text("I'll rename the module, ")));
  steps.push_back(step(200ms, text("then run the tests.")));
  steps.push_back(step(300ms, plan({kRunning, kWaiting, kWaiting})));
  steps.push_back(step(100ms, start("t1", "read_file", "src/settings.rs", "path: src/settings.rs")));
  steps.push_back(step(200ms, finish("t1", kDone, Code{"rust", lines_of(kSettings)}, 200ms)));
  steps.push_back(step(100ms, usage(12'400)));
  steps.push_back(step(100ms, plan({kDone, kRunning, kWaiting})));
  steps.push_back(step(300ms, start("t2", "edit_file", "src/settings.rs", "")));
  steps.push_back(step(100ms, ask("t2", "src/settings.rs  +1 -1")));
  steps.push_back(step(100ms, finish("t2", kDone,
                                  diff("src/settings.rs", {{Change::Same, 12, "pub struct Settings {"},
                                                           {Change::Removed, 13, "    pub theme: String,"},
                                                           {Change::Added, 13, "    pub theme: Theme,"},
                                                           {Change::Same, 14, "    pub language: String,"}}),
                                  100ms)));
  steps.push_back(step(200ms, plan({kDone, kDone, kRunning})));
  steps.push_back(step(200ms, start("t3", "run_tests", "cargo test", "command: cargo test")));
  steps.push_back(step(3400ms, finish("t3", kDone, std::string(kTests), 3400ms)));
  steps.push_back(step(200ms, plan({kDone, kDone, kDone})));
  steps.push_back(step(300ms, text("Done: `Settings.theme` is now a `Theme`, and the 12 tests pass.")));
  steps.push_back(step(100ms, usage(15'800)));
  steps.push_back(step(100ms, event::Done{}));

  std::vector<Step> denied;
  denied.push_back(step(200ms, finish("t2", kCancelled, std::nullopt, 0ms)));
  denied.push_back(step(200ms, plan({kDone, kCancelled, kCancelled})));
  denied.push_back(step(300ms, text("Understood: I left src/settings.rs as it was.")));
  denied.push_back(step(100ms, event::Done{}));
  return {std::move(steps), std::move(denied)};
}

Script next() {
  std::vector<Step> steps;
  steps.push_back(step(400ms, reply()));
  steps.push_back(step(100ms, usage(18'200)));
  steps.push_back(step(300ms, text("It is an enum with the three choices of the Appearance page:\n")));
  steps.push_back(step(300ms, text("```rust\npub enum Theme {\n")));
  steps.push_back(step(300ms, text("    System,\n")));
  steps.push_back(step(300ms, text("    Dark,\n")));
  steps.push_back(step(300ms, text("    Light")));
  steps.push_back(step(300ms, text(",\n}\n```\n")));
  steps.push_back(step(300ms, text("I'll make System its default.")));
  steps.push_back(step(200ms, start("t4", "edit_file", "src/theme.rs", "")));
  steps.push_back(step(100ms, ask("t4", "src/theme.rs  +2 -0")));
  steps.push_back(step(100ms, finish("t4", State::Done,
                                  diff("src/theme.rs", {{Change::Added, 1, "#[derive(Default)]"},
                                                        {Change::Same, 2, "pub enum Theme {"},
                                                        {Change::Added, 3, "    #[default]"},
                                                        {Change::Same, 4, "    System,"}}),
                                  100ms)));
  steps.push_back(step(300ms, text("Done: `Theme` now defaults to `System`.")));
  steps.push_back(step(100ms, usage(18'900)));
  steps.push_back(step(100ms, event::Done{}));

  std::vector<Step> denied;
  denied.push_back(step(200ms, finish("t4", State::Cancelled, std::nullopt, 0ms)));
  denied.push_back(step(300ms, text("Understood: I left src/theme.rs as it was.")));
  denied.push_back(step(100ms, event::Done{}));
  return {std::move(steps), std::move(denied)};
}

void Demo::play(Script script, Time at) {
  steps_ = std::move(script.steps);
  denied_ = std::move(script.denied);
  waiting_.reset();
  due_ = at + (steps_.empty() ? Time{0} : steps_.front().wait);
}

void Demo::send(std::string_view /*text*/, Time at) {
  play(exchanges_ == 0 ? first() : next(), at);
  ++exchanges_;
}

std::vector<std::pair<Time, Event>> Demo::poll(Time at) {
  std::vector<std::pair<Time, Event>> events;
  while (!waiting_ && !steps_.empty() && due_ <= at) {
    Step current = std::move(steps_.front());
    steps_.erase(steps_.begin());
    const Time when = due_;
    if (const auto* question = std::get_if<event::Approval>(&current.event)) {
      waiting_ = question->id;
    }
    events.emplace_back(when, std::move(current.event));
    if (!steps_.empty()) {
      due_ = when + steps_.front().wait;
    }
  }
  return events;
}

void Demo::answer(std::string_view id, Answer choice, Time at) {
  if (waiting_ != id) {
    return;
  }
  waiting_.reset();
  if (choice == Answer::Deny) {
    play({std::exchange(denied_, {}), {}}, at);
  } else {
    due_ = at + (steps_.empty() ? Time{0} : steps_.front().wait);
  }
}

void Demo::stop() {
  steps_.clear();
  denied_.clear();
  waiting_.reset();
}

bool Demo::busy() const {
  return !steps_.empty();
}

}  // namespace app::agent::demo
