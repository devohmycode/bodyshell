// The conversation as plain data, the events that change it, and `Conversation::apply`, the pure function that
// applies one: tests feed it events and look at the result, with no clock and no terminal. The time an event
// happened is given with it (the page's clock), for the durations it shows.
#pragma once

#include <chrono>
#include <cstdint>
#include <optional>
#include <string>
#include <string_view>
#include <utility>
#include <variant>
#include <vector>

namespace app::agent {

/// A time on the page's clock: from when the page started, in milliseconds.
using Time = std::chrono::milliseconds;

/// Who speaks.
enum class Who { You, Assistant };

/// The state of a task of the plan or of a tool call.
enum class State { Waiting, Running, Done, Failed, Cancelled };

/// How much a tool call that asks first could break.
enum class Risk { Low, Medium, High };

/// The answer to an approval. Always holds until the app closes: the next calls of the same tool run without
/// asking.
enum class Answer { Once, Always, Deny };

/// What the agent is doing, as the status line says it.
enum class Activity { Ready, Thinking, Writing, RunningTool, WaitingApproval, Stopped, Error };

/// Whether the composer takes text: no answer is in progress.
[[nodiscard]] bool takes_text(Activity activity);

struct Task {
  std::string title;
  State state = State::Waiting;
  bool operator==(const Task&) const = default;
};

/// A line of a diff: unchanged, added or removed.
enum class Change { Same, Added, Removed };

struct DiffLine {
  Change change = Change::Same;
  /// Its number in the file: the old file's for a removed line, the new file's otherwise.
  int number = 0;
  std::string text;
  bool operator==(const DiffLine&) const = default;
};

/// A change to a file.
struct Diff {
  std::string path;
  std::vector<DiffLine> lines;

  /// How many lines were added, and how many removed.
  [[nodiscard]] std::pair<int, int> counts() const;
  bool operator==(const Diff&) const = default;
};

/// Code, with the name of its language.
struct Code {
  std::string language;
  std::vector<std::string> lines;
  bool operator==(const Code&) const = default;
};

/// What a tool call gives back: a text, a diff or code.
using Output = std::variant<std::string, Diff, Code>;

/// The question a tool call asks before it runs.
struct Approval {
  /// What it would touch: a path, a command.
  std::string touches;
  Risk risk = Risk::Low;
  bool operator==(const Approval&) const = default;
};

struct ToolCall {
  std::string id;
  std::string name;
  /// Its arguments in a few words, on its line.
  std::string summary;
  /// Its arguments in full, shown unfolded (may be empty).
  std::string args;
  State state = State::Running;
  /// When it started (or was allowed), on the page's clock.
  Time started{0};
  std::optional<Time> duration;
  std::optional<Output> output;
  /// The question it asks, until it is answered.
  std::optional<Approval> approval;
  std::optional<Answer> answer;
  bool open = false;
  bool operator==(const ToolCall&) const = default;
};

// ---------------------------------------------------------------- the blocks of a turn

/// A text of the turn; `streaming` while it still arrives.
struct TextBlock {
  std::string text;
  bool streaming = false;
  bool operator==(const TextBlock&) const = default;
};

/// The model's reasoning: it grows, then folds once it ended (`took`).
struct ReasoningBlock {
  std::string text;
  Time started{0};
  std::optional<Time> took;
  bool open = false;
  bool operator==(const ReasoningBlock&) const = default;
};

struct PlanBlock {
  std::vector<Task> tasks;
  bool operator==(const PlanBlock&) const = default;
};

/// The message a turn ended on, when it ended on an error.
struct ErrorBlock {
  std::string message;
  bool operator==(const ErrorBlock&) const = default;
};

/// A piece of a turn, in the order it came.
using Block = std::variant<TextBlock, ReasoningBlock, PlanBlock, ToolCall, ErrorBlock>;

/// Whether a block folds and unfolds: a reasoning once it ended, a tool call with arguments or a result.
[[nodiscard]] bool foldable(const Block& block);

/// A turn: who speaks, and its blocks.
struct Turn {
  Who who = Who::You;
  std::vector<Block> blocks;
  bool operator==(const Turn&) const = default;
};

// ---------------------------------------------------------------- the events

namespace event {

/// A turn starts.
struct Message {
  Who who = Who::You;
  std::string text;
  bool operator==(const Message&) const = default;
};
/// The reasoning grows.
struct Reasoning {
  std::string text;
  bool operator==(const Reasoning&) const = default;
};
/// The reasoning ends: it folds, with how long it took.
struct ReasoningEnd {
  bool operator==(const ReasoningEnd&) const = default;
};
/// The answer grows by a piece.
struct Text {
  std::string piece;
  bool operator==(const Text&) const = default;
};
/// The plan is replaced.
struct Plan {
  std::vector<Task> tasks;
  bool operator==(const Plan&) const = default;
};
/// A tool call appears, running.
struct ToolStart {
  std::string id;
  std::string name;
  std::string summary;
  std::string args;
  bool operator==(const ToolStart&) const = default;
};
/// The agent waits for an answer before the call `id` runs.
struct Approval {
  std::string id;
  std::string tool;
  std::string touches;
  Risk risk = Risk::Low;
  bool operator==(const Approval&) const = default;
};
/// The call takes its final state and result.
struct ToolEnd {
  std::string id;
  State state = State::Done;
  std::optional<Output> output;
  Time duration{0};
  bool operator==(const ToolEnd&) const = default;
};
/// The context meter moves.
struct Usage {
  std::uint64_t used = 0;
  std::uint64_t limit = 0;
  bool operator==(const Usage&) const = default;
};
/// The turn ends.
struct Done {
  bool operator==(const Done&) const = default;
};
/// The turn was stopped.
struct Stopped {
  bool operator==(const Stopped&) const = default;
};
/// The turn ends on an error (a real agent sends it; the demo does not).
struct Error {
  std::string message;
  bool operator==(const Error&) const = default;
};

}  // namespace event

/// What a source of events (the demo, an agent) tells the page.
using Event = std::variant<event::Message, event::Reasoning, event::ReasoningEnd, event::Text, event::Plan,
                           event::ToolStart, event::Approval, event::ToolEnd, event::Usage, event::Done,
                           event::Stopped, event::Error>;

// ---------------------------------------------------------------- the conversation

/// The whole conversation, with the model's name and how full its context is.
struct Conversation {
  Conversation(std::string model, std::uint64_t limit);

  std::vector<Turn> turns;
  Activity activity = Activity::Ready;
  std::string model;
  std::uint64_t used = 0;
  std::uint64_t limit = 0;

  /// Applies an event that happened at `at`. Pure: the result depends only on the conversation, the event and
  /// `at`.
  void apply(const Event& event, Time at);
  /// The person's answer to the approval of the call `id`, at `at`: the call runs, or is cancelled.
  void answer(std::string_view id, Answer answer, Time at);

  /// The tool call that waits for an answer, if one does.
  [[nodiscard]] const ToolCall* pending() const;
  /// How many blocks fold.
  [[nodiscard]] int folds() const;
  /// Whether the `n`th block that folds is unfolded.
  [[nodiscard]] bool fold_open(int n) const;
  /// Folds or unfolds the `n`th block that folds.
  void toggle(int n);

  bool operator==(const Conversation&) const = default;

 private:
  /// The assistant's turn in progress; one starts if the last turn is not the assistant's.
  Turn& assistant();
  [[nodiscard]] ToolCall* tool(std::string_view id);
  /// The last turn stops growing: its text stops arriving, its reasoning ends.
  void settle(Time at);
  /// What was running or waiting in the last turn is cancelled.
  void cancel();
};

}  // namespace app::agent
