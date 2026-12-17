// The Agent page (module `agents`): a person talks with an AI agent and follows what it does. The conversation takes
// the room on top and scrolls; the composer is pinned to the bottom, with the status line under it. The page keeps
// the conversation as plain data (src/agent/events.hpp) and gets its events from a `Source`: the demo, or a real
// agent given to `connect`.
//
// The shell lets the page lay itself out in the whole content area (`draw`), gives it its keys first while the focus
// is in the content (`on_key`, Tab and Esc included) and its mouse events (`on_mouse`), and shows its keys in the
// status bar (`hints`).
//
// Keys: in the composer, Enter sends, Ctrl+O (or Alt+Enter) adds a line, ↑ brings back the last message, Esc stops
// the answer, Tab goes to the conversation. In the conversation, ↑ ↓ move between the blocks that fold, Enter folds
// or unfolds, Page Up and Page Down scroll, End follows the latest line, Tab goes back. An approval takes the focus
// when it comes: ← → and Enter, or y, a, n, answer it; Esc stops the answer.
#pragma once

#include <chrono>
#include <cstdint>
#include <memory>
#include <optional>
#include <set>
#include <string>
#include <vector>

#include <ftxui/component/event.hpp>
#include <ftxui/component/mouse.hpp>
#include <ftxui/dom/elements.hpp>
#include <ftxui/screen/box.hpp>

#include "agent/composer.hpp"
#include "agent/conversation.hpp"
#include "agent/events.hpp"
#include "agent/source.hpp"
#include "pages/page.hpp"

namespace app {

class AgentPage : public Page {
 public:
  /// The part of the page that has the focus.
  enum class Part { Composer, Conversation, Approval };

  /// A key of the status bar: what to press, what it does, and how much it matters.
  struct Hint {
    std::string key;
    std::string action;
    int weight;
  };

  /// The page, its events coming from the demo.
  explicit AgentPage(Shell& shell);

  /// Plugs a source of events in, in place of the demo: a real agent. `model` and `limit` are the model's name and
  /// its context's size, for the status line.
  void connect(std::unique_ptr<agent::Source> source, std::string model, std::uint64_t limit);

  [[nodiscard]] i18n::Key title() const override { return "page.agent"; }
  /// Nothing: the page lays itself out in the whole area (`draw`).
  [[nodiscard]] Doc body(int width) override;
  /// The events that arrived are applied; returns whether an answer is coming.
  bool tick() override;

  /// The page in an area of `width` × `height`: the conversation, a rule, the composer and the status line.
  [[nodiscard]] ftxui::Element draw(int width, int height);
  /// A key, while the focus is in the content; returns whether the page used it (the shell takes the others: Esc
  /// back to the pane, q, ?, 1 … 9, Ctrl+B).
  bool on_key(const ftxui::Event& event);
  /// The wheel over the conversation scrolls it; a click folds a block, answers the approval or focuses the
  /// composer. Returns whether the event landed on the page.
  bool on_mouse(const ftxui::Mouse& mouse);
  /// The keys that work in the part that has the focus.
  [[nodiscard]] std::vector<Hint> hints(bool pane_shown) const;
  /// Whether an approval came and asked for the focus since the last call.
  bool take_focus();

  /// Only the built-in simulation can inject a failure or replay a turn.
  [[nodiscard]] bool is_demo() const;
  void interrupt(bool fail);
  void restart();

  /// The page's clock: the time since the page was first drawn.
  [[nodiscard]] agent::Time clock() const;
  /// Whether something moves on the page (an answer arrives, a time runs).
  [[nodiscard]] bool moving() const;

  agent::Conversation conversation;
  agent::Composer composer;
  agent::conversation::View view;
  Part part = Part::Composer;
  /// The block that folds which has the focus in the conversation, by its number.
  int selected = 0;
  /// The approval's focused choice.
  int choice = 0;
  /// The tools that Always allow lets run without asking, until the app closes (not saved).
  std::set<std::string> always;

 private:
  void receive(agent::Event event, agent::Time at);
  void answer(const std::string& id, agent::Answer choice, agent::Time at);
  void stop();
  void send();
  bool composer_key(const ftxui::Event& event);
  bool conversation_key(const ftxui::Event& event);
  bool approval_key(const ftxui::Event& event);
  [[nodiscard]] agent::Ctx ctx(int width) const;

  std::unique_ptr<agent::Source> source_;
  /// When the page's clock started: at the first draw or key.
  mutable std::optional<std::chrono::steady_clock::time_point> epoch_;
  /// Brings the focused block into view at the next draw.
  bool reveal_ = false;
  bool asks_focus_ = false;
  /// Where the page was last drawn, for the mouse: the conversation, its first row in view, the block each row
  /// heads and the choices on it; the composer.
  ftxui::Box conversation_box_;
  ftxui::Box composer_box_;
  int scroll_ = 0;
  std::vector<agent::Row> drawn_;
};

/// The Agent page.
[[nodiscard]] std::shared_ptr<AgentPage> agent_page(Shell& shell);

}  // namespace app
