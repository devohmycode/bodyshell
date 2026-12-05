#include "text.hpp"

#include <algorithm>
#include <cstddef>
#include <utility>

#include <ftxui/screen/string.hpp>

namespace app::text {

namespace {

/// Wraps one paragraph (a text without `\n`) and adds its lines to `lines`.
void wrap_paragraph(std::string_view paragraph, int max, std::vector<std::string>& lines) {
  std::string line;
  int line_width = 0;
  const auto end_line = [&] {
    lines.push_back(std::move(line));
    line.clear();
    line_width = 0;
  };
  std::size_t at = 0;
  while (at < paragraph.size()) {
    const std::size_t space = paragraph.find(' ', at);
    const std::string_view word = paragraph.substr(at, space == std::string_view::npos ? space : space - at);
    at = space == std::string_view::npos ? paragraph.size() : space + 1;
    if (word.empty()) {
      continue;
    }
    const int word_width = width(word);
    const int needed = line.empty() ? word_width : line_width + 1 + word_width;
    if (needed <= max) {
      if (!line.empty()) {
        line += ' ';
      }
      line += word;
      line_width = needed;
      continue;
    }
    if (!line.empty()) {
      end_line();
    }
    // a word longer than the line is cut where it must
    for (const std::string& glyph : ftxui::Utf8ToGlyphs(word)) {
      if (glyph.empty()) {
        continue;  // the second cell of a wide character
      }
      const int glyph_width = width(glyph);
      if (line_width + glyph_width > max) {
        end_line();
      }
      line += glyph;
      line_width += glyph_width;
    }
  }
  lines.push_back(std::move(line));
}

}  // namespace

int width(std::string_view text) {
  return ftxui::string_width(text);
}

std::vector<std::string> wrap(std::string_view text, int max) {
  max = std::max(max, 1);
  std::vector<std::string> lines;
  std::size_t start = 0;
  while (true) {
    const std::size_t end = text.find('\n', start);
    if (end == std::string_view::npos) {
      wrap_paragraph(text.substr(start), max, lines);
      return lines;
    }
    wrap_paragraph(text.substr(start, end - start), max, lines);
    start = end + 1;
  }
}

std::string truncate(std::string_view text, int max, std::string_view ellipsis) {
  if (width(text) <= max) {
    return std::string(text);
  }
  const int ellipsis_width = width(ellipsis);
  const int room = std::max(0, max - ellipsis_width);
  std::string out;
  int used = 0;
  for (const std::string& glyph : ftxui::Utf8ToGlyphs(text)) {
    if (glyph.empty()) {
      continue;
    }
    const int glyph_width = width(glyph);
    if (used + glyph_width > room) {
      break;
    }
    out += glyph;
    used += glyph_width;
  }
  if (max >= ellipsis_width) {
    out += ellipsis;
  }
  return out;
}

std::string pad(std::string_view text, int columns) {
  std::string out(text);
  out.append(static_cast<std::size_t>(std::max(0, columns - width(text))), ' ');
  return out;
}

std::string repeat(std::string_view text, int count) {
  std::string out;
  out.reserve(text.size() * static_cast<std::size_t>(std::max(0, count)));
  for (int i = 0; i < count; ++i) {
    out += text;
  }
  return out;
}

}  // namespace app::text
