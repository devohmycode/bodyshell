// A code block: the name of its language above it, then its lines with their numbers. A line too long for the area
// is cut with an ellipsis; nothing scrolls sideways. What an answer or a tool call unfolds; it also works alone:
// `element(code_block::rows(code, 0, false, ctx))`.
#pragma once

#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace app::agent::code_block {

/// The block's rows, `indent` columns in; `caret` ends its last line with the mark of a text still arriving.
[[nodiscard]] Rows rows(const Code& code, int indent, bool caret, const Ctx& ctx);

}  // namespace app::agent::code_block
