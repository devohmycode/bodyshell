// A tool call: one line with its state mark, the tool's name, a summary of its arguments, and its duration on the
// right (after the note of its approval, `allowed once`). Unfolded, its arguments and its result: a text of twelve
// lines at most (then `… 8 more lines`), a diff or code. While it waits for an answer, it is drawn as its approval.
#pragma once

#include <optional>
#include <string>

#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace app::agent::tool_call {

/// The most lines of a result an unfolded call shows.
inline constexpr int kMaxLines = 12;

/// The note an answered approval leaves on the call's line.
[[nodiscard]] std::string note(Answer answer, i18n::Lang lang);

/// The call's rows, `indent` columns in; `fold` is its number among the blocks that fold, when it folds.
[[nodiscard]] Rows rows(const ToolCall& call, int indent, std::optional<int> fold, const Ctx& ctx);

}  // namespace app::agent::tool_call
