// An approval: a card where the agent asks before a tool runs, with the tool, what it would touch, the risk and three
// choices, Allow once, Always allow and Deny. Its border is in the warning colour, a high risk in the danger colour,
// and the focused choice in reverse video. Once answered, it shrinks to a note on the tool's line (tool_call.hpp).
#pragma once

#include <array>
#include <string>
#include <string_view>

#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace app::agent::approval {

/// The choices, in their order on the card.
inline constexpr std::array<Answer, 3> kChoices{Answer::Once, Answer::Always, Answer::Deny};

/// The label of a choice.
[[nodiscard]] std::string label(Answer answer, i18n::Lang lang);

/// The card's rows, `indent` columns in, two columns short of the right edge. The rows of the choices say where
/// each choice is.
[[nodiscard]] Rows rows(std::string_view tool, const Approval& approval, int indent, const Ctx& ctx);

}  // namespace app::agent::approval
