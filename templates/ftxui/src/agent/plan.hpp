// The plan: the agent's task list with a count, `Plan 1/3`, then each task with its state mark. The marks are the
// same for a tool call: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII).
#pragma once

#include <vector>

#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace app::agent::plan {

/// The mark of a state, in its colour.
[[nodiscard]] Span mark(State state, const Theme& t);

/// The plan's rows, `indent` columns in; its tasks two columns further.
[[nodiscard]] Rows rows(const std::vector<Task>& tasks, int indent, const Ctx& ctx);

}  // namespace app::agent::plan
