#include "agent/composer.hpp"

#include <algorithm>
#include <utility>

#include "agent/rows.hpp"
#include "elements.hpp"
#include "text.hpp"

namespace app::agent {

namespace {

/// A text cut into its characters (code points, each kept in UTF-8).
std::vector<std::string> characters(std::string_view text) {
  std::vector<std::string> out;
  for (const char c : text) {
    const bool continuation = (static_cast<unsigned char>(c) & 0xC0U) == 0x80U;
    if (continuation && !out.empty()) {
      out.back() += c;
    } else {
      out.emplace_back(1, c);
    }
  }
  return out;
}

/// The byte where character `index` starts.
std::size_t byte_of(std::string_view text, int index) {
  std::size_t at = 0;
  for (const std::string& character : characters(text)) {
    if (index-- <= 0) {
      break;
    }
    at += character.size();
  }
  return at;
}

}  // namespace

bool Composer::handle(const ftxui::Event& event) {
  const auto chars = characters(text);
  const int length = static_cast<int>(chars.size());
  if (event.is_character()) {
    insert(event.character());
  } else if (event == ftxui::Event::Backspace) {
    if (cursor_ > 0) {
      --cursor_;
      text.erase(byte_of(text, cursor_), chars[static_cast<std::size_t>(cursor_)].size());
    }
  } else if (event == ftxui::Event::Delete) {
    if (cursor_ < length) {
      text.erase(byte_of(text, cursor_), chars[static_cast<std::size_t>(cursor_)].size());
    }
  } else if (event == ftxui::Event::ArrowLeft) {
    cursor_ = std::max(0, cursor_ - 1);
  } else if (event == ftxui::Event::ArrowRight) {
    cursor_ = std::min(length, cursor_ + 1);
  } else if (event == ftxui::Event::Home) {
    cursor_ = 0;
  } else if (event == ftxui::Event::End) {
    cursor_ = length;
  } else {
    return false;
  }
  return true;
}

void Composer::new_line() {
  insert("\n");
}

void Composer::insert(std::string_view glyphs) {
  text.insert(byte_of(text, cursor_), glyphs);
  cursor_ += static_cast<int>(characters(glyphs).size());
}

std::string Composer::take() {
  std::string message = std::exchange(text, {});
  cursor_ = 0;
  last_ = message;
  return message;
}

void Composer::recall() {
  if (last_) {
    text = *last_;
    cursor_ = static_cast<int>(characters(text).size());
  }
}

Composer::Layout Composer::layout(int room) const {
  room = std::max(room, 1);
  Layout out{.rows = {std::string()}};
  const auto chars = characters(text);
  for (std::size_t i = 0; i < chars.size(); ++i) {
    if (static_cast<int>(i) == cursor_) {
      out.row = static_cast<int>(out.rows.size()) - 1;
      out.column = text::width(out.rows.back());
    }
    if (chars[i] == "\n") {
      out.rows.emplace_back();
    } else if (text::width(out.rows.back()) + text::width(chars[i]) > room) {
      out.rows.push_back(chars[i]);
    } else {
      out.rows.back() += chars[i];
    }
  }
  if (cursor_ >= static_cast<int>(chars.size())) {
    out.row = static_cast<int>(out.rows.size()) - 1;
    out.column = text::width(out.rows.back());
    // a full row puts the cursor at the start of the next one
    if (out.column >= room) {
      out.rows.emplace_back();
      out.row = static_cast<int>(out.rows.size()) - 1;
      out.column = 0;
    }
  }
  return out;
}

int Composer::height(int width) const {
  return std::clamp(static_cast<int>(layout(width - 2).rows.size()), 1, kMaxRows);
}

ftxui::Element Composer::element(const Theme& t, int width, int lines, bool focused,
                                 const std::optional<std::string>& notice, std::string_view placeholder) const {
  const Span prompt{"> ", focused ? t.accent() : t.muted()};
  const Style cursor = over(t.text(), Style{.inverted = true});
  const int shown = std::clamp(lines, 1, kMaxRows);
  Rows rows;
  if (notice) {
    rows.push_back({.spans = {prompt, {*notice, t.muted()}}});
  } else if (text.empty()) {
    const auto chars = characters(placeholder);
    if (focused && !chars.empty()) {
      const std::string rest(placeholder.substr(chars.front().size()));
      rows.push_back({.spans = {prompt, {chars.front(), cursor}, {rest, t.muted()}}});
    } else {
      rows.push_back({.spans = {prompt, {std::string(placeholder), t.muted()}}});
    }
  } else {
    const Layout at = layout(width - 2);
    const int first = std::max(0, at.row + 1 - shown);
    for (int i = first; i < std::min(first + shown, static_cast<int>(at.rows.size())); ++i) {
      const std::string& line = at.rows[static_cast<std::size_t>(i)];
      Row row{.spans = {i == 0 ? prompt : gap(2)}};
      if (focused && i == at.row) {
        // the character under the cursor, in reverse video
        std::string before;
        std::string under = " ";
        std::string after;
        bool placed = false;
        int column = 0;
        for (const std::string& character : characters(line)) {
          if (column < at.column) {
            before += character;
          } else if (!placed) {
            under = character;
            placed = true;
          } else {
            after += character;
          }
          column += text::width(character);
        }
        row.spans.push_back({before, t.text()});
        row.spans.push_back({under, cursor});
        row.spans.push_back({after, t.text()});
      } else {
        row.spans.push_back({line, t.text()});
      }
      rows.push_back(std::move(row));
    }
  }
  while (static_cast<int>(rows.size()) < shown) {
    rows.push_back({});
  }
  return agent::element(rows);
}

}  // namespace app::agent
