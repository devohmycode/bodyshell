#include "agent/reasoning.hpp"

#include <algorithm>
#include <string>

#include "text.hpp"

namespace app::agent::reasoning {

Rows rows(const ReasoningBlock& reasoning, int indent, std::optional<int> fold, const Ctx& ctx) {
  const Theme& t = ctx.t;
  if (!reasoning.took) {
    const auto secs = std::max<std::int64_t>(0, (ctx.now - reasoning.started).count()) / 1000;
    const std::string label = std::string(i18n::tr(ctx.lang, "agent.thinking")) + std::string(t.sym->ellipsis) + " " +
                              std::to_string(secs) + " s";
    return {{.spans = {gap(indent), {label, t.muted()}}}};
  }
  const auto secs = (std::max<std::int64_t>(0, reasoning.took->count()) + 500) / 1000;
  const std::string mark(reasoning.open ? t.sym->dropdown : t.sym->pointer);
  const std::string label = mark + " " + i18n::tr(ctx.lang, "agent.thought", {{"seconds", std::to_string(secs)}});
  Row head{.spans = {gap(indent), {label, t.muted()}}, .fold = fold};
  if (fold && fold == ctx.selected) {
    head = selected(std::move(head), indent, ctx.width, t);
  }
  Rows out{std::move(head)};
  if (reasoning.open) {
    for (const std::string& line : text::wrap(reasoning.text, ctx.width - indent - 2)) {
      out.push_back({.spans = {gap(indent + 2), {line, t.muted()}}});
    }
  }
  return out;
}

}  // namespace app::agent::reasoning
