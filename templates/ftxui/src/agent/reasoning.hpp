// The reasoning: `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded (`▾`), its
// text under it, in muted text.
#pragma once

#include <optional>

#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace app::agent::reasoning {

/// The reasoning's rows, `indent` columns in. `fold` is its number among the blocks that fold, once it folds.
[[nodiscard]] Rows rows(const ReasoningBlock& reasoning, int indent, std::optional<int> fold, const Ctx& ctx);

}  // namespace app::agent::reasoning
