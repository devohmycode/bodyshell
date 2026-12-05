#include "agent/diff.hpp"

#include <algorithm>
#include <string>

#include "text.hpp"

namespace app::agent::diff {

std::vector<Span> counts(const Diff& diff, const Theme& t) {
  const auto [added, removed] = diff.counts();
  return {{"+" + std::to_string(added), t.success()}, gap(1), {"-" + std::to_string(removed), t.danger()}};
}

Rows rows(const Diff& diff, int indent, bool with_counts, const Ctx& ctx) {
  const Theme& t = ctx.t;
  const int room = ctx.width - indent;
  Row head{.spans = {gap(indent)}};
  for (Span& span : fit({{diff.path, t.text()}}, room, t)) {
    head.spans.push_back(std::move(span));
  }
  if (with_counts) {
    head.spans.push_back(gap(2));
    for (Span& span : counts(diff, t)) {
      head.spans.push_back(std::move(span));
    }
  }
  Rows out{std::move(head)};
  std::size_t digits = 1;
  for (const DiffLine& line : diff.lines) {
    digits = std::max(digits, std::to_string(line.number).size());
  }
  for (const DiffLine& line : diff.lines) {
    const char* sign = " ";
    Style number_style = t.muted();
    Style style = t.text();
    if (line.change == Change::Added) {
      sign = "+";
      number_style = style = t.success();
    } else if (line.change == Change::Removed) {
      sign = "-";
      number_style = style = t.danger();
    }
    const std::string number = std::to_string(line.number);
    const std::string prefix = std::string(digits - number.size(), ' ') + number + " " + sign + " ";
    Row row{.spans = {gap(indent), {prefix, number_style}}};
    for (Span& span : fit({{line.text, style}}, room - text::width(prefix), t)) {
      row.spans.push_back(std::move(span));
    }
    out.push_back(std::move(row));
  }
  return out;
}

}  // namespace app::agent::diff
