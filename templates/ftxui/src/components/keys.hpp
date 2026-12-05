// The keys the shell and the components share (docs: README, "Keys").
#pragma once

#include <ftxui/component/event.hpp>

namespace app::keys {

/// Whether a key moves up: ↑ or k.
[[nodiscard]] inline bool up(const ftxui::Event& event) {
  return event == ftxui::Event::ArrowUp || event == ftxui::Event::Character('k');
}

/// Whether a key moves down: ↓ or j.
[[nodiscard]] inline bool down(const ftxui::Event& event) {
  return event == ftxui::Event::ArrowDown || event == ftxui::Event::Character('j');
}

/// Whether a key moves left: ← or h.
[[nodiscard]] inline bool left(const ftxui::Event& event) {
  return event == ftxui::Event::ArrowLeft || event == ftxui::Event::Character('h');
}

/// Whether a key moves right: → or l.
[[nodiscard]] inline bool right(const ftxui::Event& event) {
  return event == ftxui::Event::ArrowRight || event == ftxui::Event::Character('l');
}

/// Whether a key presses a button or ticks a box: Enter or Space.
[[nodiscard]] inline bool press(const ftxui::Event& event) {
  return event == ftxui::Event::Return || event == ftxui::Event::Character(' ');
}

/// Whether a mouse event is a click of the left button.
[[nodiscard]] inline bool click(ftxui::Event event) {
  return event.is_mouse() && event.mouse().button == ftxui::Mouse::Left &&
         event.mouse().motion == ftxui::Mouse::Pressed;
}

}  // namespace app::keys
