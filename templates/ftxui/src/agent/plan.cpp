#include "agent/plan.hpp"

#include <algorithm>
#include <string>

namespace app::agent::plan {

Span mark(State state, const Theme& t) {
  const Symbols& s = *t.sym;
  switch (state) {
    case State::Waiting:
      return {std::string(s.waiting), t.muted()};
    case State::Running:
      return {std::string(s.running), t.accent()};
    case State::Done:
      return {std::string(s.done), t.success()};
    case State::Failed:
      return {std::string(s.failed), t.danger()};
    case State::Cancelled:
      break;
  }
  return {std::string(s.cancelled), t.muted()};
}

Rows rows(const std::vector<Task>& tasks, int indent, const Ctx& ctx) {
  const Theme& t = ctx.t;
  const auto done = std::count_if(tasks.begin(), tasks.end(), [](const Task& task) { return task.state == State::Done; });
  const std::string count = i18n::tr(ctx.lang, "agent.plan",
                                     {{"done", std::to_string(done)}, {"total", std::to_string(tasks.size())}});
  Rows out;
  out.push_back({.spans = {gap(indent), {count, t.text()}}});
  const int room = ctx.width - indent - 4;
  for (const Task& task : tasks) {
    Row row{.spans = {gap(indent + 2), mark(task.state, t), gap(1)}};
    for (Span& span : fit({{task.title, t.text()}}, room, t)) {
      row.spans.push_back(std::move(span));
    }
    out.push_back(std::move(row));
  }
  return out;
}

}  // namespace app::agent::plan
