// A change to a file: its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a
// removed one. The signs carry the meaning, so a diff reads the same without colours. What a tool call unfolds; it
// also works alone: `element(diff::rows(d, 0, true, ctx))`.
#pragma once

#include <vector>

#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace app::agent::diff {

/// `+2 -1`: how many lines were added and removed, in their colours.
[[nodiscard]] std::vector<Span> counts(const Diff& diff, const Theme& t);

/// The diff's rows, `indent` columns in. `with_counts` puts `+2 -1` after the path (a tool call shows them on its own
/// line instead).
[[nodiscard]] Rows rows(const Diff& diff, int indent, bool with_counts, const Ctx& ctx);

}  // namespace app::agent::diff
