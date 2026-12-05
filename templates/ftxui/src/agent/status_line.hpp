// The status line under the composer: the model's name, the context used over its limit with a percentage, and what
// the agent is doing. The context meter is muted, in the warning colour from 80 % and the danger colour from 95 %.
#pragma once

#include <cstdint>
#include <string>

#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace app::agent::status_line {

/// What the agent is doing, in words.
[[nodiscard]] std::string activity(Activity state, const Theme& t, i18n::Lang lang);

/// How full the context is, in percent of its limit.
[[nodiscard]] std::uint64_t percent(std::uint64_t used, std::uint64_t limit);

/// The line, two columns in.
[[nodiscard]] Row line(const Conversation& conversation, const Theme& t, i18n::Lang lang);

}  // namespace app::agent::status_line
