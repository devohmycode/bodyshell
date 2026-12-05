// Streaming text: an answer that arrives in pieces, wrapped at the width of the area, with a `▍` mark at its end
// while it comes. The code between two ``` fences is drawn as a code block; nothing else is read as Markdown.
#pragma once

#include <string>
#include <string_view>
#include <variant>
#include <vector>

#include "agent/events.hpp"
#include "agent/rows.hpp"

namespace app::agent::streaming {

/// A piece of a text: a paragraph, or the code between two fences (the last one may still be open).
using Piece = std::variant<std::string, Code>;

/// A text cut into its paragraphs and its code blocks.
[[nodiscard]] std::vector<Piece> pieces(std::string_view text);

/// The text's rows, `indent` columns in; its code blocks two columns further.
[[nodiscard]] Rows rows(std::string_view text, bool streaming, int indent, const Ctx& ctx);

}  // namespace app::agent::streaming
