#include "agent/message.hpp"

#include <optional>
#include <string>
#include <utility>

#include "agent/plan.hpp"
#include "agent/reasoning.hpp"
#include "agent/streaming.hpp"
#include "agent/tool_call.hpp"
#include "text.hpp"

namespace app::agent::message {

Rows rows(const Turn& turn, int& fold, const Ctx& ctx) {
  const Theme& t = ctx.t;
  const Span who = turn.who == Who::You ? Span{std::string(i18n::tr(ctx.lang, "agent.you")), t.accent()}
                                        : Span{std::string(i18n::tr(ctx.lang, "agent.assistant")), t.bold()};
  Rows out{{.spans = {who}}};
  const auto add = [&out](Rows more) {
    for (Row& row : more) {
      out.push_back(std::move(row));
    }
  };
  for (const Block& block : turn.blocks) {
    std::optional<int> number;
    if (foldable(block)) {
      number = fold++;
    }
    if (const auto* answer = std::get_if<TextBlock>(&block)) {
      add(streaming::rows(answer->text, answer->streaming, 2, ctx));
    } else if (const auto* thought = std::get_if<ReasoningBlock>(&block)) {
      add(reasoning::rows(*thought, 2, number, ctx));
    } else if (const auto* tasks = std::get_if<PlanBlock>(&block)) {
      add(plan::rows(tasks->tasks, 2, ctx));
    } else if (const auto* call = std::get_if<ToolCall>(&block)) {
      add(tool_call::rows(*call, 2, number, ctx));
    } else if (const auto* error = std::get_if<ErrorBlock>(&block)) {
      bool first = true;
      for (const std::string& line : app::text::wrap(error->message, ctx.width - 4)) {
        const Span mark = first ? plan::mark(State::Failed, t) : gap(1);
        out.push_back({.spans = {gap(2), mark, gap(1), {line, t.danger()}}});
        first = false;
      }
    }
  }
  return out;
}

}  // namespace app::agent::message
