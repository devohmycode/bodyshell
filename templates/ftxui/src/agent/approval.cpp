#include "agent/approval.hpp"

#include <algorithm>
#include <utility>
#include <vector>

#include "text.hpp"

namespace app::agent::approval {

std::string label(Answer answer, i18n::Lang lang) {
  switch (answer) {
    case Answer::Once:
      return std::string(i18n::tr(lang, "agent.choice.once"));
    case Answer::Always:
      return std::string(i18n::tr(lang, "agent.choice.always"));
    case Answer::Deny:
      break;
  }
  return std::string(i18n::tr(lang, "agent.choice.deny"));
}

Rows rows(std::string_view tool, const Approval& approval, int indent, const Ctx& ctx) {
  const Theme& t = ctx.t;
  const BorderChars& b = t.sym->border;
  const Style line = t.warning();
  const auto border = [&](std::string_view piece, int count = 1) { return Span{text::repeat(piece, count), line}; };
  // the card, and what fits between its borders with a column of margin on each side
  const int card = std::max(ctx.width - indent - 2, 12);
  const int inside = card - 4;
  const auto side = [&](std::vector<Span> content, std::vector<Choice> choices = {}) {
    int used = 0;
    for (const Span& span : content) {
      used += text::width(span.text);
    }
    Row row{.spans = {gap(indent), border(b.vertical), gap(1)}, .choices = std::move(choices)};
    for (Span& span : content) {
      row.spans.push_back(std::move(span));
    }
    row.spans.push_back(gap(std::max(0, inside - used) + 1));
    row.spans.push_back(border(b.vertical));
    return row;
  };

  // ┌ Allow edit_file? ──────── low risk ─┐
  std::string risk;
  Style risk_style = line;
  switch (approval.risk) {
    case Risk::Low:
      risk = i18n::tr(ctx.lang, "agent.risk.low");
      break;
    case Risk::Medium:
      risk = i18n::tr(ctx.lang, "agent.risk.medium");
      break;
    case Risk::High:
      risk = i18n::tr(ctx.lang, "agent.risk.high");
      risk_style = t.danger();
      break;
  }
  risk = " " + risk + " ";
  const std::string title = " " + i18n::tr(ctx.lang, "agent.allow", {{"tool", tool}}) + " ";
  const int room = card - 2;
  Row top{.spans = {gap(indent), border(b.top_left)}};
  int title_width = 0;
  for (Span& span : fit({{title, t.bold()}}, room - 1, t)) {
    title_width += text::width(span.text);
    top.spans.push_back(std::move(span));
  }
  const int fill = room - title_width;
  const int risk_width = text::width(risk);
  if (fill > risk_width + 1) {
    top.spans.push_back(border(b.horizontal, fill - risk_width - 1));
    top.spans.push_back({risk, risk_style});
    top.spans.push_back(border(b.horizontal));
  } else {
    top.spans.push_back(border(b.horizontal, fill));
  }
  top.spans.push_back(border(b.top_right));
  Rows out{std::move(top)};

  // │ src/settings.rs  +1 -1 │
  out.push_back(side(fit({{approval.touches, t.text()}}, inside, t)));

  // │ [ Allow once ]  [ Always allow ]  [ Deny ] │, on as many rows as the width needs
  const int first = indent + 2;
  std::vector<Span> choices_row;
  std::vector<Choice> places;
  int used = 0;
  for (std::size_t i = 0; i < kChoices.size(); ++i) {
    const std::string choice = "[ " + label(kChoices[i], ctx.lang) + " ]";
    const int w = text::width(choice);
    if (used > 0 && used + 2 + w > inside) {
      out.push_back(side(std::exchange(choices_row, {}), std::exchange(places, {})));
      used = 0;
    }
    if (used > 0) {
      choices_row.push_back(gap(2));
      used += 2;
    }
    const bool focused = ctx.choice == static_cast<int>(i);
    places.push_back({first + used, first + used + w, static_cast<int>(i)});
    choices_row.push_back({choice, focused ? over(t.text(), Style{.inverted = true}) : t.text()});
    used += w;
  }
  out.push_back(side(std::move(choices_row), std::move(places)));

  // └────┘
  out.push_back({.spans = {gap(indent), border(b.bottom_left), border(b.horizontal, room), border(b.bottom_right)}});
  return out;
}

}  // namespace app::agent::approval
