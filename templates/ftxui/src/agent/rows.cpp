#include "agent/rows.hpp"

#include <algorithm>
#include <utility>

#include "elements.hpp"
#include "text.hpp"

namespace app::agent {

int Row::width() const {
  int columns = 0;
  for (const Span& span : spans) {
    columns += text::width(span.text);
  }
  return columns;
}

std::string Row::text() const {
  std::string out;
  for (const Span& span : spans) {
    out += span.text;
  }
  return out;
}

Span gap(int columns) {
  return {std::string(static_cast<std::size_t>(std::max(0, columns)), ' '), {}};
}

Style over(const Style& base, const Style& top) {
  Style out = base;
  if (top.fg) {
    out.fg = top.fg;
  }
  if (top.bg) {
    out.bg = top.bg;
  }
  out.bold = base.bold || top.bold;
  out.underlined = base.underlined || top.underlined;
  out.inverted = base.inverted || top.inverted;
  return out;
}

std::vector<Span> fit(const std::vector<Span>& pieces, int room, const Theme& t) {
  std::vector<Span> spans;
  int used = 0;
  for (const Span& piece : pieces) {
    const int w = text::width(piece.text);
    if (used + w <= room) {
      used += w;
      spans.push_back(piece);
      continue;
    }
    spans.push_back({text::truncate(piece.text, std::max(0, room - used), t.sym->ellipsis), piece.style});
    break;
  }
  return spans;
}

Row selected(Row row, int from, int width, const Theme& t) {
  row.spans.push_back(gap(width - row.width()));
  const Style style = t.selected(true);
  int column = 0;
  for (Span& span : row.spans) {
    if (column >= from) {
      span.style = over(span.style, style);
    }
    column += text::width(span.text);
  }
  return row;
}

std::string tenths(std::int64_t value, i18n::Lang lang) {
  const char* separator = lang == i18n::Lang::Fr ? "," : ".";
  return std::to_string(value / 10) + separator + std::to_string(value % 10);
}

std::string seconds(Time time, i18n::Lang lang) {
  return tenths((std::max<std::int64_t>(0, time.count()) + 50) / 100, lang) + " s";
}

std::string tokens(std::uint64_t count, i18n::Lang lang) {
  const auto shortened = [&](std::uint64_t unit, const char* name) {
    const auto value = static_cast<std::int64_t>((count * 10 + unit / 2) / unit);
    std::string text = tenths(value, lang);
    if (value % 10 == 0) {
      text = std::to_string(value / 10);
    }
    return text + name;
  };
  if (count >= 1'000'000) {
    return shortened(1'000'000, "M");
  }
  if (count >= 1'000) {
    return shortened(1'000, "k");
  }
  return std::to_string(count);
}

std::vector<std::string> lines_of(std::string_view text) {
  std::vector<std::string> lines;
  std::size_t start = 0;
  while (start < text.size()) {
    const std::size_t end = text.find('\n', start);
    std::string_view line = text.substr(start, end == std::string_view::npos ? end : end - start);
    if (line.ends_with('\r')) {
      line.remove_suffix(1);
    }
    lines.emplace_back(line);
    if (end == std::string_view::npos) {
      break;
    }
    start = end + 1;
  }
  return lines;
}

ftxui::Element element(const Row& row) {
  if (row.spans.empty()) {
    return ftxui::text("");
  }
  ftxui::Elements parts;
  for (const Span& span : row.spans) {
    parts.push_back(styled(span.text, span.style));
  }
  return ftxui::hbox(std::move(parts));
}

ftxui::Element element(const Rows& rows) {
  ftxui::Elements lines;
  for (const Row& row : rows) {
    lines.push_back(element(row));
  }
  return ftxui::vbox(std::move(lines));
}

}  // namespace app::agent
