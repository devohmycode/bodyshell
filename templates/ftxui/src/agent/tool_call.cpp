#include "agent/tool_call.hpp"

#include <algorithm>
#include <utility>
#include <vector>

#include "agent/approval.hpp"
#include "agent/code_block.hpp"
#include "agent/diff.hpp"
#include "agent/plan.hpp"
#include "text.hpp"

namespace app::agent::tool_call {

namespace {

void add(Row& row, std::vector<Span> spans) {
  for (Span& span : spans) {
    row.spans.push_back(std::move(span));
  }
}

/// A line of an unfolded call, cut at the edge.
Row cut(const std::string& line, const Style& style, int indent, const Ctx& ctx) {
  Row row{.spans = {gap(indent)}};
  add(row, fit({{line, style}}, ctx.width - indent, ctx.t));
  return row;
}

}  // namespace

std::string note(Answer answer, i18n::Lang lang) {
  switch (answer) {
    case Answer::Once:
      return std::string(i18n::tr(lang, "agent.note.once"));
    case Answer::Always:
      return std::string(i18n::tr(lang, "agent.note.always"));
    case Answer::Deny:
      break;
  }
  return std::string(i18n::tr(lang, "agent.note.denied"));
}

Rows rows(const ToolCall& call, int indent, std::optional<int> fold, const Ctx& ctx) {
  if (call.approval) {
    return approval::rows(call.name, *call.approval, indent, ctx);
  }
  const Theme& t = ctx.t;
  // on the right: the note of its approval and its duration (the time so far while it runs)
  std::vector<std::string> right_parts;
  if (call.answer) {
    right_parts.push_back(note(*call.answer, ctx.lang));
  }
  if (call.state != State::Waiting && call.state != State::Cancelled) {
    if (call.duration) {
      right_parts.push_back(seconds(*call.duration, ctx.lang));
    } else if (call.state == State::Running) {
      right_parts.push_back(seconds(ctx.now - call.started, ctx.lang));
    }
  }
  std::string right;
  for (const std::string& part : right_parts) {
    if (!right.empty()) {
      right += " " + std::string(t.sym->dot) + " ";
    }
    right += part;
  }
  const int right_width = text::width(right);

  // on the left: mark, name, summary, and the counts of a diff
  const int room = ctx.width - indent - 2 - (right_width > 0 ? right_width + 1 : 0);
  std::vector<Span> pieces{{call.name, t.text()}};
  if (!call.summary.empty()) {
    pieces.push_back({"  " + call.summary, t.text()});
  }
  Row head{.spans = {gap(indent), plan::mark(call.state, t), gap(1)}, .fold = fold};
  add(head, fit(pieces, room, t));
  if (call.output) {
    if (const auto* d = std::get_if<Diff>(&*call.output)) {
      std::vector<Span> counts = diff::counts(*d, t);
      int counts_width = 0;
      for (const Span& span : counts) {
        counts_width += text::width(span.text);
      }
      if (head.width() + 2 + counts_width + right_width < ctx.width) {
        head.spans.push_back(gap(2));
        add(head, std::move(counts));
      }
    }
  }
  if (right_width > 0) {
    head.spans.push_back(gap(ctx.width - head.width() - right_width));
    head.spans.push_back({right, t.muted()});
  }
  if (fold && fold == ctx.selected) {
    head = selected(std::move(head), indent, ctx.width, t);
  }
  Rows out{std::move(head)};
  if (!call.open) {
    return out;
  }

  const int inner = indent + 4;
  for (const std::string& line : lines_of(call.args)) {
    out.push_back(cut(line, t.muted(), inner, ctx));
  }
  std::size_t more = 0;
  const auto take = [](const auto& lines) {
    return std::vector(lines.begin(), lines.begin() + static_cast<std::ptrdiff_t>(
                                                         std::min(lines.size(), static_cast<std::size_t>(kMaxLines))));
  };
  if (call.output) {
    if (const auto* result = std::get_if<std::string>(&*call.output)) {
      const std::vector<std::string> lines = lines_of(*result);
      for (const std::string& line : take(lines)) {
        out.push_back(cut(line, t.text(), inner, ctx));
      }
      more = lines.size() - take(lines).size();
    } else if (const auto* d = std::get_if<Diff>(&*call.output)) {
      for (Row& row : diff::rows(Diff{d->path, take(d->lines)}, inner, false, ctx)) {
        out.push_back(std::move(row));
      }
      more = d->lines.size() - take(d->lines).size();
    } else if (const auto* code = std::get_if<Code>(&*call.output)) {
      for (Row& row : code_block::rows(Code{code->language, take(code->lines)}, inner, false, ctx)) {
        out.push_back(std::move(row));
      }
      more = code->lines.size() - take(code->lines).size();
    }
  }
  if (more > 0) {
    const std::string label = more == 1 ? std::string(i18n::tr(ctx.lang, "agent.more.one"))
                                        : i18n::tr(ctx.lang, "agent.more", {{"count", std::to_string(more)}});
    out.push_back({.spans = {gap(inner), {std::string(t.sym->ellipsis) + " " + label, t.muted()}}});
  }
  return out;
}

}  // namespace app::agent::tool_call
