// The demo: a script of events with the time to wait before each, played when a message is sent, so that the page is
// alive at once. The first message plays a sample exchange (reasoning, a plan, three tool calls, one of which asks
// first); the next ones play a shorter exchange that calls the same tool, which shows what Always allow does.
// Answering the approval lets the script go on; Deny cancels the call and closes the turn; Esc stops it.
//
// The sample exchange (its messages, file names and code) is data in English only, in demo.cpp; replace `Demo` with
// a source of the same events to plug a real agent in (source.hpp).
#pragma once

#include <cstdint>
#include <optional>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

#include "agent/events.hpp"
#include "agent/source.hpp"

namespace app::agent::demo {

/// The model the status line names.
inline constexpr std::string_view kModel = "demo-model";
/// Its context's limit, in tokens.
inline constexpr std::uint64_t kLimit = 200'000;

/// An event and the time to wait before it.
struct Step {
  Time wait{0};
  Event event;
};

/// The steps of an exchange, and the ones it ends with when its approval is denied.
struct Script {
  std::vector<Step> steps;
  std::vector<Step> denied;
};

/// The first exchange: rename a field, with an approval before the edit.
[[nodiscard]] Script first();
/// The next exchanges: show the new type, then edit it with the same tool.
[[nodiscard]] Script next();

/// The player: it sends the script's events when their time comes, on the clock the page gives it.
class Demo : public Source {
 public:
  void send(std::string_view text, Time at) override;
  /// Start the interrupted sample again with the same approval step.
  void replay(Time at) { play(exchanges_ <= 1 ? first() : next(), at); }
  std::vector<std::pair<Time, Event>> poll(Time at) override;
  void answer(std::string_view id, Answer answer, Time at) override;
  void stop() override;
  [[nodiscard]] bool busy() const override;

 private:
  void play(Script script, Time at);

  /// The steps left to play, and the ones to play instead when the approval is denied.
  std::vector<Step> steps_;
  std::vector<Step> denied_;
  /// When the next step is due.
  Time due_{0};
  /// The approval the script waits for.
  std::optional<std::string> waiting_;
  /// How many messages were answered.
  int exchanges_ = 0;
};

}  // namespace app::agent::demo
