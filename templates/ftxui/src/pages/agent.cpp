#include "pages/agent.hpp"

#include <algorithm>
#include <utility>

#include "agent/approval.hpp"
#include "agent/demo.hpp"
#include "agent/status_line.hpp"
#include "components/keys.hpp"
#include "elements.hpp"
#include "shell.hpp"
#include "text.hpp"

namespace app {

namespace {

using agent::Activity;
using agent::Answer;

/// Ctrl+O, or Alt+Enter where the terminal reports it: a new line in the composer. (Ctrl+J is Enter for FTXUI: both
/// reach it as a line feed.)
bool is_new_line(const ftxui::Event& event) {
  return event == ftxui::Event::CtrlO || event == ftxui::Event::Special("\x1b\r") ||
         event == ftxui::Event::Special("\x1b\n");
}

bool is_tab(const ftxui::Event& event) {
  return event == ftxui::Event::Tab || event == ftxui::Event::TabReverse;
}

}  // namespace

// @bodyshell-example agent-demo
AgentPage::AgentPage(Shell& shell)
    : Page(shell, PageId::Agent),
      conversation(std::string(agent::demo::kModel), agent::demo::kLimit),
      source_(std::make_unique<agent::demo::Demo>()) {}
// @bodyshell-example-end

void AgentPage::connect(std::unique_ptr<agent::Source> source, std::string model, std::uint64_t limit) {
  source_ = std::move(source);
  conversation = agent::Conversation(std::move(model), limit);
  part = Part::Composer;
}

Doc AgentPage::body(int /*width*/) {
  return {};
}

agent::Time AgentPage::clock() const {
  const auto now = shell_.now();
  if (!epoch_) {
    epoch_ = now;
  }
  return std::max(agent::Time{0}, std::chrono::duration_cast<agent::Time>(now - *epoch_));
}

bool AgentPage::moving() const {
  return source_->busy() && conversation.pending() == nullptr;
}

bool AgentPage::tick() {
  const agent::Time at = clock();
  // an answered approval lets the next events come at once: take them in the same tick
  for (int round = 0; round < 100; ++round) {
    auto events = source_->poll(at);
    if (events.empty()) {
      break;
    }
    for (auto& [when, event] : events) {
      receive(std::move(event), when);
    }
  }
  return moving();
}

bool AgentPage::is_demo() const {
  return dynamic_cast<agent::demo::Demo*>(source_.get()) != nullptr;
}

void AgentPage::interrupt(bool fail) {
  if (agent::takes_text(conversation.activity)) {
    return;
  }
  if (!fail) {
    stop();
  } else if (is_demo() && !conversation.pending()) {
    source_->stop();
    receive(agent::event::Error{std::string(tr("actions.failed"))}, clock());
    part = Part::Composer;
  }
}

void AgentPage::restart() {
  const auto state = conversation.activity;
  if (!is_demo() || (state != Activity::Stopped && state != Activity::Error)) {
    return;
  }
  // Never resend an external request or carry an interrupted approval forward.
  static_cast<agent::demo::Demo&>(*source_).replay(clock());
  conversation.activity = Activity::Thinking;
  part = Part::Composer;
  view.end();
}

bool AgentPage::take_focus() {
  return std::exchange(asks_focus_, false);
}

// @bodyshell-example agent-model
/// An event arrives: the conversation takes it; an approval takes the focus, unless Always allow answers it.
void AgentPage::receive(agent::Event event, agent::Time at) {
  std::optional<std::pair<std::string, std::string>> asks;
  if (const auto* question = std::get_if<agent::event::Approval>(&event)) {
    asks = std::pair{question->id, question->tool};
  }
  conversation.apply(event, at);
  view.arrived();
  if (asks) {
    if (always.contains(asks->second)) {
      answer(asks->first, Answer::Always, at);
    } else {
      part = Part::Approval;
      choice = 0;
      asks_focus_ = true;
    }
  }
  if (part == Part::Approval && conversation.pending() == nullptr) {
    part = Part::Composer;
  }
}
// @bodyshell-example-end

/// The answer to the approval of the call `id`: it goes to the source, and the focus back to the composer.
void AgentPage::answer(const std::string& id, Answer choice_made, agent::Time at) {
  if (const agent::ToolCall* call = conversation.pending();
      choice_made == Answer::Always && call != nullptr && call->id == id) {
    always.insert(call->name);
  }
  conversation.answer(id, choice_made, at);
  source_->answer(id, choice_made, at);
  part = Part::Composer;
}

/// Esc: the answer in progress stops.
void AgentPage::stop() {
  source_->stop();
  conversation.apply(agent::event::Stopped{}, clock());
  part = Part::Composer;
}

/// Enter: the message goes, and the view follows the latest line again.
void AgentPage::send() {
  if (composer.text.find_first_not_of(" \n\t") == std::string::npos) {
    return;
  }
  const agent::Time at = clock();
  std::string text = composer.take();
  conversation.apply(agent::event::Message{agent::Who::You, text}, at);
  source_->send(text, at);
  view.end();
}

bool AgentPage::on_key(const ftxui::Event& event) {
  if (event == ftxui::Event::PageUp || event == ftxui::Event::PageDown) {
    view.page(event == ftxui::Event::PageDown);
    return true;
  }
  if (part == Part::Approval && conversation.pending() != nullptr) {
    return approval_key(event);
  }
  if (part == Part::Conversation) {
    return conversation_key(event);
  }
  return composer_key(event);
}

bool AgentPage::composer_key(const ftxui::Event& event) {
  const bool busy = !agent::takes_text(conversation.activity);
  if (is_tab(event)) {
    part = Part::Conversation;
    return true;
  }
  if (event == ftxui::Event::Escape) {
    if (!busy) {
      return false;  // the shell's rule: back to the pane
    }
    stop();
    return true;
  }
  if (busy) {
    // while the agent answers, the composer takes no text (it says why); ? still opens the help
    if (event == ftxui::Event::Character('?')) {
      return false;
    }
    return event.is_character() || event == ftxui::Event::Return || event == ftxui::Event::Backspace ||
           event == ftxui::Event::Delete || event == ftxui::Event::ArrowLeft || event == ftxui::Event::ArrowRight ||
           event == ftxui::Event::Home || event == ftxui::Event::End || is_new_line(event);
  }
  if (is_new_line(event)) {
    composer.new_line();
    return true;
  }
  if (event == ftxui::Event::Return) {
    send();
    return true;
  }
  if (event == ftxui::Event::ArrowUp && composer.empty()) {
    composer.recall();
    return true;
  }
  return composer.handle(event);
}

bool AgentPage::conversation_key(const ftxui::Event& event) {
  const int last = std::max(0, conversation.folds() - 1);
  if (is_tab(event)) {
    part = conversation.pending() != nullptr ? Part::Approval : Part::Composer;
  } else if (keys::up(event)) {
    selected = std::max(0, selected - 1);
  } else if (keys::down(event)) {
    selected = std::min(selected + 1, last);
  } else if (keys::press(event)) {
    conversation.toggle(selected);
  } else if (event == ftxui::Event::End) {
    view.end();
  } else {
    return false;
  }
  reveal_ = event != ftxui::Event::End;
  return true;
}

bool AgentPage::approval_key(const ftxui::Event& event) {
  const agent::ToolCall* call = conversation.pending();
  if (call == nullptr) {
    return false;
  }
  const std::string id = call->id;
  const int choices = static_cast<int>(agent::approval::kChoices.size());
  if (keys::left(event)) {
    choice = std::max(0, choice - 1);
    return true;
  }
  if (keys::right(event)) {
    choice = std::min(choice + 1, choices - 1);
    return true;
  }
  if (is_tab(event)) {
    part = Part::Conversation;
    return true;
  }
  if (event == ftxui::Event::Escape) {
    stop();
    return true;
  }
  Answer picked = Answer::Once;
  if (keys::press(event)) {
    picked = agent::approval::kChoices[static_cast<std::size_t>(std::clamp(choice, 0, choices - 1))];
  } else if (event == ftxui::Event::Character('y')) {
    picked = Answer::Once;
  } else if (event == ftxui::Event::Character('a')) {
    picked = Answer::Always;
  } else if (event == ftxui::Event::Character('n')) {
    picked = Answer::Deny;
  } else {
    return false;
  }
  answer(id, picked, clock());
  return true;
}

bool AgentPage::on_mouse(const ftxui::Mouse& mouse) {
  const bool wheel = mouse.button == ftxui::Mouse::WheelUp || mouse.button == ftxui::Mouse::WheelDown;
  if (wheel) {
    if (!conversation_box_.Contain(mouse.x, mouse.y)) {
      return false;
    }
    view.scroll_by(mouse.button == ftxui::Mouse::WheelDown ? 3 : -3);
    return true;
  }
  if (mouse.button != ftxui::Mouse::Left || mouse.motion != ftxui::Mouse::Pressed) {
    return false;
  }
  if (composer_box_.Contain(mouse.x, mouse.y)) {
    part = Part::Composer;
    return true;
  }
  if (!conversation_box_.Contain(mouse.x, mouse.y)) {
    return false;
  }
  const auto row = static_cast<std::size_t>(scroll_ + mouse.y - conversation_box_.y_min);
  if (row >= drawn_.size()) {
    return true;
  }
  const int x = mouse.x - conversation_box_.x_min;
  const agent::Row& hit = drawn_[row];
  for (const agent::Choice& place : hit.choices) {
    if (x >= place.first && x < place.end) {
      if (const agent::ToolCall* call = conversation.pending()) {
        answer(call->id, agent::approval::kChoices[static_cast<std::size_t>(place.index)], clock());
      }
      return true;
    }
  }
  if (hit.fold) {
    part = Part::Conversation;
    selected = *hit.fold;
    conversation.toggle(*hit.fold);
  }
  return true;
}

agent::Ctx AgentPage::ctx(int width) const {
  return {.t = theme(), .lang = shell_.lang(), .width = width, .now = clock()};
}

ftxui::Element AgentPage::draw(int width, int height) {
  const Theme& t = theme();
  const bool has_focus = shell_.focus() == Focus::Content && &shell_.page() == this;
  if (part == Part::Approval && conversation.pending() == nullptr) {
    part = Part::Composer;
  }
  selected = std::clamp(selected, 0, std::max(0, conversation.folds() - 1));
  const int field = std::min(composer.height(width), std::max(1, height - 3));
  agent::Ctx c = ctx(width);
  if (has_focus && part == Part::Conversation) {
    c.selected = selected;
  }
  if (has_focus && part == Part::Approval) {
    c.choice = choice;
  }
  // @bodyshell-example conversation, message, plan, reasoning, streaming, tool-call, approval, diff, code-block
  agent::Rows rows = agent::conversation::rows(conversation, c);
  std::optional<int> reveal;
  if (std::exchange(reveal_, false)) {
    for (std::size_t i = 0; i < rows.size(); ++i) {
      if (rows[i].fold == selected) {
        reveal = static_cast<int>(i);
        break;
      }
    }
  }
  ftxui::Element talk = view.element(rows, height - field - 2, c, reveal) | ftxui::reflect(conversation_box_);
  // @bodyshell-example-end
  // @bodyshell-example composer
  std::optional<std::string> notice;
  if (conversation.activity == Activity::WaitingApproval) {
    notice = tr("agent.waiting") + std::string(t.sym->ellipsis);
  } else if (!agent::takes_text(conversation.activity)) {
    notice = std::string();
  }
  ftxui::Element field_element =
      composer.element(t, width, field, has_focus && part == Part::Composer, notice, tr("agent.placeholder")) |
      ftxui::reflect(composer_box_);
  // @bodyshell-example-end
  scroll_ = view.scroll;
  drawn_ = std::move(rows);
  std::string progress;
  if (!conversation.turns.empty()) {
    for (const auto& block : conversation.turns.back().blocks) {
      if (const auto* plan = std::get_if<agent::PlanBlock>(&block); plan && !plan->tasks.empty()) {
        const auto done = std::count_if(plan->tasks.begin(), plan->tasks.end(),
                                        [](const auto& task) { return task.state == agent::State::Done; });
        progress = " " + std::string(tr("actions.progress")) + " " + std::to_string(done) + "/" +
                   std::to_string(plan->tasks.size()) + " ";
      }
    }
  }
  return ftxui::vbox({
      std::move(talk),
      styled(progress + text::repeat(t.sym->rule, std::max(0, width - text::width(progress))), t.border(false)),
      std::move(field_element),
      // @bodyshell-example status-line
      agent::element(agent::status_line::line(conversation, t, shell_.lang())),
      // @bodyshell-example-end
  });
}

std::vector<AgentPage::Hint> AgentPage::hints(bool pane_shown) const {
  const Theme& t = theme();
  const auto hint = [this](std::string key, i18n::Key action, int weight) {
    return Hint{std::move(key), tr(action), weight};
  };
  const std::string enter = tr("key.enter");
  const std::string esc = tr("key.esc");
  const Hint scroll = hint(tr("key.page_up_down"), "hint.scroll", 5);
  std::vector<Hint> out;
  if (part == Part::Approval && conversation.pending() != nullptr) {
    return {hint(std::string(t.sym->left_right), "hint.choose", 7), hint(enter, "hint.answer", 8),
            hint("y", "hint.once", 6),
            hint("a", "hint.always", 6),
            hint("n", "hint.deny", 6),
            hint("?", "hint.help", 5)};
  }
  if (part == Part::Conversation) {
    out = {hint(std::string(t.sym->up_down), "hint.move", 7),
           conversation.fold_open(selected) ? hint(enter, "hint.fold", 7) : hint(enter, "hint.unfold", 7), scroll,
           hint(tr("key.end"), "hint.follow", 5), hint("Tab", "hint.composer", 6)};
  } else if (!agent::takes_text(conversation.activity)) {
    return {hint(esc, "hint.stop", 8), hint("Tab", "hint.conversation", 6), scroll, hint("Ctrl+B", "hint.pane", 3),
            hint("?", "hint.help", 7)};
  } else {
    out = {hint(enter, "hint.send", 8), hint("Ctrl+O", "hint.new_line", 5), hint("Tab", "hint.conversation", 6)};
  }
  if (pane_shown) {
    out.push_back(hint(esc, "hint.back", 4));
  }
  out.push_back(hint("Ctrl+B", "hint.pane", 3));
  if (part == Part::Conversation) {
    out.push_back(hint("?", "hint.help", 8));
    out.push_back(hint("q", "hint.quit", 9));
  } else {
    out.push_back(hint("Ctrl+C", "hint.quit", 9));
  }
  return out;
}

std::shared_ptr<AgentPage> agent_page(Shell& shell) {
  return std::make_shared<AgentPage>(shell);
}

}  // namespace app
