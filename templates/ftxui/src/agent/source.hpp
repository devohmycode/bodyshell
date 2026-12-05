// Where the Agent page's events come from: the demo (demo.hpp), or a real agent. To plug an agent in, write a class
// that derives from `Source` and give it to the page: `shell->agent().connect(std::make_unique<MyAgent>(), "my-model",
// 200'000)` in src/main.cpp (README, "Plugging a real agent in"). Times are the page's clock.
#pragma once

#include <string_view>
#include <utility>
#include <vector>

#include "agent/events.hpp"

namespace app::agent {

class Source {
 public:
  Source() = default;
  Source(const Source&) = delete;
  Source& operator=(const Source&) = delete;
  virtual ~Source() = default;

  /// A message was sent: answer it.
  virtual void send(std::string_view text, Time at) = 0;
  /// The events that arrived by `at`, in order, each with the time it happened. The page calls it at each tick of
  /// the event loop: a source that waits on the network does it on its own thread and hands the events over here.
  virtual std::vector<std::pair<Time, Event>> poll(Time at) = 0;
  /// The person answered the approval of the tool call `id`.
  virtual void answer(std::string_view id, Answer answer, Time at) = 0;
  /// Esc: stop the answer in progress.
  virtual void stop() = 0;
  /// Whether an answer is in progress (the page then draws again often).
  [[nodiscard]] virtual bool busy() const = 0;
};

}  // namespace app::agent
