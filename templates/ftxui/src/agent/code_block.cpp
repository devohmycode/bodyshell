#include "agent/code_block.hpp"

#include <string>

#include "text.hpp"

namespace app::agent::code_block {

Rows rows(const Code& code, int indent, bool caret, const Ctx& ctx) {
  const Theme& t = ctx.t;
  const int room = ctx.width - indent;
  const Span mark{std::string(t.sym->caret), t.accent()};
  Rows out;
  if (!code.language.empty()) {
    out.push_back({.spans = {gap(indent), {code.language, t.muted()}}});
  }
  const std::size_t digits = std::to_string(code.lines.size()).size();
  for (std::size_t i = 0; i < code.lines.size(); ++i) {
    const std::string number = std::to_string(i + 1);
    const std::string prefix = std::string(digits - number.size(), ' ') + number + "  ";
    const bool last = i + 1 == code.lines.size();
    const int code_room = room - text::width(prefix) - (caret && last ? 1 : 0);
    Row row{.spans = {gap(indent), {prefix, t.muted()}}};
    for (Span& span : fit({{code.lines[i], t.text()}}, code_room, t)) {
      row.spans.push_back(std::move(span));
    }
    if (caret && last) {
      row.spans.push_back(mark);
    }
    out.push_back(std::move(row));
  }
  if (caret && code.lines.empty()) {
    out.push_back({.spans = {gap(indent), mark}});
  }
  return out;
}

}  // namespace app::agent::code_block
