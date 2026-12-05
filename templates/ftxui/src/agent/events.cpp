#include "agent/events.hpp"

#include <algorithm>
#include <utility>

namespace app::agent {

namespace {

/// The visitor made of one lambda per kind of event.
template <typename... Lambdas>
struct Overloaded : Lambdas... {
  using Lambdas::operator()...;
};
template <typename... Lambdas>
Overloaded(Lambdas...) -> Overloaded<Lambdas...>;

void end_text(Turn& turn) {
  for (Block& block : turn.blocks) {
    if (auto* text = std::get_if<TextBlock>(&block)) {
      text->streaming = false;
    }
  }
}

void end_reasoning(Turn& turn, Time at) {
  for (Block& block : turn.blocks) {
    if (auto* reasoning = std::get_if<ReasoningBlock>(&block); reasoning && !reasoning->took) {
      reasoning->took = std::max(Time{0}, at - reasoning->started);
    }
  }
}

bool is_open(const Block& block) {
  if (const auto* reasoning = std::get_if<ReasoningBlock>(&block)) {
    return reasoning->open;
  }
  if (const auto* call = std::get_if<ToolCall>(&block)) {
    return call->open;
  }
  return false;
}

void flip(Block& block) {
  if (auto* reasoning = std::get_if<ReasoningBlock>(&block)) {
    reasoning->open = !reasoning->open;
  } else if (auto* call = std::get_if<ToolCall>(&block)) {
    call->open = !call->open;
  }
}

}  // namespace

bool takes_text(Activity activity) {
  return activity == Activity::Ready || activity == Activity::Stopped || activity == Activity::Error;
}

std::pair<int, int> Diff::counts() const {
  const auto count = [this](Change change) {
    return static_cast<int>(
        std::count_if(lines.begin(), lines.end(), [change](const DiffLine& line) { return line.change == change; }));
  };
  return {count(Change::Added), count(Change::Removed)};
}

bool foldable(const Block& block) {
  if (const auto* reasoning = std::get_if<ReasoningBlock>(&block)) {
    return reasoning->took.has_value();
  }
  if (const auto* call = std::get_if<ToolCall>(&block)) {
    return !call->approval && (!call->args.empty() || call->output);
  }
  return false;
}

Conversation::Conversation(std::string model_name, std::uint64_t context_limit)
    : model(std::move(model_name)), limit(context_limit) {}

void Conversation::apply(const Event& event, Time at) {
  std::visit(
      Overloaded{
          [&](const event::Message& e) {
            settle(at);
            Turn turn{e.who, {}};
            if (!e.text.empty()) {
              turn.blocks.emplace_back(TextBlock{e.text, e.who == Who::Assistant});
            }
            turns.push_back(std::move(turn));
            activity = Activity::Thinking;
          },
          [&](const event::Reasoning& e) {
            Turn& turn = assistant();
            auto* last = turn.blocks.empty() ? nullptr : std::get_if<ReasoningBlock>(&turn.blocks.back());
            if (last && !last->took) {
              last->text += e.text;
            } else {
              end_text(turn);
              turn.blocks.emplace_back(ReasoningBlock{e.text, at, std::nullopt, false});
            }
            activity = Activity::Thinking;
          },
          [&](const event::ReasoningEnd&) { end_reasoning(assistant(), at); },
          [&](const event::Text& e) {
            Turn& turn = assistant();
            end_reasoning(turn, at);
            auto* last = turn.blocks.empty() ? nullptr : std::get_if<TextBlock>(&turn.blocks.back());
            if (last && last->streaming) {
              last->text += e.piece;
            } else {
              turn.blocks.emplace_back(TextBlock{e.piece, true});
            }
            activity = Activity::Writing;
          },
          [&](const event::Plan& e) {
            Turn& turn = assistant();
            end_text(turn);
            const auto plan = std::find_if(turn.blocks.begin(), turn.blocks.end(),
                                           [](const Block& block) { return std::holds_alternative<PlanBlock>(block); });
            if (plan != turn.blocks.end()) {
              *plan = PlanBlock{e.tasks};
            } else {
              turn.blocks.emplace_back(PlanBlock{e.tasks});
            }
          },
          [&](const event::ToolStart& e) {
            Turn& turn = assistant();
            end_text(turn);
            end_reasoning(turn, at);
            ToolCall call;
            call.id = e.id;
            call.name = e.name;
            call.summary = e.summary;
            call.args = e.args;
            call.state = State::Running;
            call.started = at;
            turn.blocks.emplace_back(std::move(call));
            activity = Activity::RunningTool;
          },
          [&](const event::Approval& e) {
            const agent::Approval question{e.touches, e.risk};
            if (ToolCall* call = tool(e.id)) {
              call->approval = question;
              call->state = State::Waiting;
            } else {
              Turn& turn = assistant();
              end_text(turn);
              ToolCall asked;
              asked.id = e.id;
              asked.name = e.tool;
              asked.summary = e.touches;
              asked.state = State::Waiting;
              asked.started = at;
              asked.approval = question;
              turn.blocks.emplace_back(std::move(asked));
            }
            activity = Activity::WaitingApproval;
          },
          [&](const event::ToolEnd& e) {
            if (ToolCall* call = tool(e.id)) {
              call->state = e.state;
              call->output = e.output;
              call->duration = e.duration;
              call->approval.reset();
            }
            activity = Activity::Thinking;
          },
          [&](const event::Usage& e) {
            used = e.used;
            limit = e.limit;
          },
          [&](const event::Done&) {
            settle(at);
            activity = Activity::Ready;
          },
          [&](const event::Stopped&) {
            settle(at);
            cancel();
            activity = Activity::Stopped;
          },
          [&](const event::Error& e) {
            settle(at);
            cancel();
            assistant().blocks.emplace_back(ErrorBlock{e.message});
            activity = Activity::Error;
          },
      },
      event);
}

void Conversation::answer(std::string_view id, Answer choice, Time at) {
  ToolCall* call = tool(id);
  if (!call || !call->approval) {
    return;
  }
  call->approval.reset();
  call->answer = choice;
  call->started = at;
  call->state = choice == Answer::Deny ? State::Cancelled : State::Running;
  activity = choice == Answer::Deny ? Activity::Thinking : Activity::RunningTool;
}

const ToolCall* Conversation::pending() const {
  for (const Turn& turn : turns) {
    for (const Block& block : turn.blocks) {
      if (const auto* call = std::get_if<ToolCall>(&block); call && call->approval) {
        return call;
      }
    }
  }
  return nullptr;
}

int Conversation::folds() const {
  int count = 0;
  for (const Turn& turn : turns) {
    count += static_cast<int>(std::count_if(turn.blocks.begin(), turn.blocks.end(), foldable));
  }
  return count;
}

bool Conversation::fold_open(int n) const {
  for (const Turn& turn : turns) {
    for (const Block& block : turn.blocks) {
      if (foldable(block) && n-- == 0) {
        return is_open(block);
      }
    }
  }
  return false;
}

void Conversation::toggle(int n) {
  for (Turn& turn : turns) {
    for (Block& block : turn.blocks) {
      if (foldable(block) && n-- == 0) {
        flip(block);
        return;
      }
    }
  }
}

Turn& Conversation::assistant() {
  if (turns.empty() || turns.back().who != Who::Assistant) {
    turns.push_back(Turn{Who::Assistant, {}});
  }
  return turns.back();
}

ToolCall* Conversation::tool(std::string_view id) {
  for (auto turn = turns.rbegin(); turn != turns.rend(); ++turn) {
    for (auto block = turn->blocks.rbegin(); block != turn->blocks.rend(); ++block) {
      if (auto* call = std::get_if<ToolCall>(&*block); call && call->id == id) {
        return call;
      }
    }
  }
  return nullptr;
}

void Conversation::settle(Time at) {
  if (!turns.empty()) {
    end_text(turns.back());
    end_reasoning(turns.back(), at);
  }
}

void Conversation::cancel() {
  if (turns.empty()) {
    return;
  }
  const auto open = [](State state) { return state == State::Running || state == State::Waiting; };
  for (Block& block : turns.back().blocks) {
    if (auto* call = std::get_if<ToolCall>(&block); call && open(call->state)) {
      call->state = State::Cancelled;
      call->approval.reset();
    } else if (auto* plan = std::get_if<PlanBlock>(&block)) {
      for (Task& task : plan->tasks) {
        if (open(task.state)) {
          task.state = State::Cancelled;
        }
      }
    }
  }
}

}  // namespace app::agent
