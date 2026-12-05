#include "agent/streaming.hpp"

#include <optional>
#include <utility>

#include "agent/code_block.hpp"
#include "text.hpp"

namespace app::agent::streaming {

namespace {

/// A text without the characters `drop` at its two ends.
std::string_view trim(std::string_view text, std::string_view drop) {
  const std::size_t first = text.find_first_not_of(drop);
  if (first == std::string_view::npos) {
    return {};
  }
  return text.substr(first, text.find_last_not_of(drop) - first + 1);
}

}  // namespace

std::vector<Piece> pieces(std::string_view text) {
  std::vector<Piece> out;
  std::string paragraph;
  bool in_paragraph = false;
  std::optional<Code> code;
  const auto flush = [&] {
    const std::string_view kept = trim(paragraph, "\n");
    if (!kept.empty()) {
      out.emplace_back(std::string(kept));
    }
    paragraph.clear();
    in_paragraph = false;
  };
  std::size_t start = 0;
  while (true) {
    const std::size_t end = text.find('\n', start);
    const std::string_view line = text.substr(start, end == std::string_view::npos ? end : end - start);
    const std::size_t indent = line.find_first_not_of(' ');
    const bool fence = indent != std::string_view::npos && line.substr(indent).starts_with("```");
    if (!code && fence) {
      flush();
      code = Code{std::string(trim(line.substr(indent + 3), " \t")), {}};
    } else if (code && fence) {
      out.emplace_back(std::move(*code));
      code.reset();
    } else if (code) {
      code->lines.emplace_back(line);
    } else {
      if (in_paragraph) {
        paragraph += '\n';
      }
      paragraph += line;
      in_paragraph = true;
    }
    if (end == std::string_view::npos) {
      break;
    }
    start = end + 1;
  }
  if (code) {
    // a fence just opened has no line yet, not an empty one
    if (!code->lines.empty() && code->lines.back().empty() && text.ends_with('\n')) {
      code->lines.pop_back();
    }
    out.emplace_back(std::move(*code));
  } else {
    flush();
  }
  return out;
}

Rows rows(std::string_view text, bool streaming, int indent, const Ctx& ctx) {
  const Theme& t = ctx.t;
  const std::vector<Piece> all = pieces(text);
  Rows out;
  for (std::size_t i = 0; i < all.size(); ++i) {
    const bool last = i + 1 == all.size();
    if (const auto* paragraph = std::get_if<std::string>(&all[i])) {
      for (const std::string& line : app::text::wrap(*paragraph, ctx.width - indent)) {
        out.push_back({.spans = {gap(indent), {line, t.text()}}});
      }
    } else {
      for (Row& row : code_block::rows(std::get<Code>(all[i]), indent + 2, streaming && last, ctx)) {
        out.push_back(std::move(row));
      }
    }
  }
  const bool ends_in_code = !all.empty() && std::holds_alternative<Code>(all.back());
  if (streaming && !ends_in_code) {
    // the mark goes after the last word, or on a row of its own when the row is full
    const Span caret{std::string(t.sym->caret), t.accent()};
    if (!out.empty() && out.back().width() + app::text::width(caret.text) <= ctx.width) {
      out.back().spans.push_back(caret);
    } else {
      out.push_back({.spans = {gap(indent), caret}});
    }
  }
  return out;
}

}  // namespace app::agent::streaming
