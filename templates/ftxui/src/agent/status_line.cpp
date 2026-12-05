#include "agent/status_line.hpp"

namespace app::agent::status_line {

std::string activity(Activity state, const Theme& t, i18n::Lang lang) {
  const auto going = [&](i18n::Key key) { return std::string(i18n::tr(lang, key)) + std::string(t.sym->ellipsis); };
  switch (state) {
    case Activity::Ready:
      return std::string(i18n::tr(lang, "agent.state.ready"));
    case Activity::Thinking:
      return going("agent.state.thinking");
    case Activity::Writing:
      return going("agent.state.writing");
    case Activity::RunningTool:
      return going("agent.state.tool");
    case Activity::WaitingApproval:
      return std::string(i18n::tr(lang, "agent.state.approval"));
    case Activity::Stopped:
      return std::string(i18n::tr(lang, "agent.state.stopped"));
    case Activity::Error:
      break;
  }
  return std::string(i18n::tr(lang, "agent.state.error"));
}

std::uint64_t percent(std::uint64_t used, std::uint64_t limit) {
  return limit == 0 ? 0 : used * 100 / limit;
}

Row line(const Conversation& conversation, const Theme& t, i18n::Lang lang) {
  const Conversation& c = conversation;
  const std::uint64_t pct = percent(c.used, c.limit);
  const std::string meter = i18n::tr(
      lang, "agent.meter",
      {{"used", tokens(c.used, lang)}, {"limit", tokens(c.limit, lang)}, {"percent", std::to_string(pct)}});
  const Style meter_style = pct >= 95 ? t.danger() : pct >= 80 ? t.warning() : t.muted();
  const Style state_style = c.activity == Activity::WaitingApproval ? t.warning()
                            : c.activity == Activity::Error         ? t.danger()
                                                                    : t.muted();
  const Span dot{" " + std::string(t.sym->dot) + " ", t.muted()};
  return {.spans = {gap(2), {c.model, t.muted()}, dot, {meter, meter_style}, dot,
                    {activity(c.activity, t, lang), state_style}}};
}

}  // namespace app::agent::status_line
