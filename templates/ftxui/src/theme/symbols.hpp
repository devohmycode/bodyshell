// The characters the interface draws with: Unicode by default, ASCII for terminals without it, as the app decides
// (from its settings, or a locale that is not UTF-8) and tells `Theme`.
#pragma once

#include <string_view>

namespace app {

/// The characters of a box: panes, cards, dialogs.
struct BorderChars {
  std::string_view top_left;
  std::string_view top_right;
  std::string_view bottom_left;
  std::string_view bottom_right;
  std::string_view horizontal;
  std::string_view vertical;
};

/// One set of drawing characters.
struct Symbols {
  BorderChars border;
  /// Horizontal rules.
  std::string_view rule;
  /// The current page in the pane, the selected row of a list.
  std::string_view pointer;
  std::string_view radio_on;
  std::string_view radio_off;
  std::string_view check_on;
  std::string_view check_off;
  std::string_view ellipsis;
  /// The arrow of a dropdown list.
  std::string_view dropdown;
  /// Between the app's name and the page, in the header.
  std::string_view chevron;
  /// Between the values of the header's state.
  std::string_view dot;
  /// Between two dimensions (`60 × 20`).
  std::string_view times;
  /// Between the tabs of a tab bar.
  std::string_view divider;
  /// The filled and the empty part of a progress bar.
  std::string_view bar_full;
  std::string_view bar_empty;
  /// The thumb of a scroll bar.
  std::string_view thumb;
  /// The frames of a spinner: one of the sets of FTXUI's `spinner` element, by its number.
  int spinner;
  /// The arrow keys, as the status bar and the hints name them.
  std::string_view up_down;
  std::string_view left_right;
  // @bodyshell:if component:plan
  /// The state of a task or a tool call, in a plan.
  std::string_view waiting;
  std::string_view running;
  std::string_view done;
  std::string_view failed;
  std::string_view cancelled;
  // @bodyshell:end
  // @bodyshell:if component:code-block
  /// The end of a text still arriving.
  std::string_view caret;
  // @bodyshell:end
  // @bodyshell:if component:conversation
  /// Something new below, in the conversation.
  std::string_view below;
  // @bodyshell:end
};

inline constexpr Symbols kUnicode{
    .border = {.top_left = "┌",
               .top_right = "┐",
               .bottom_left = "└",
               .bottom_right = "┘",
               .horizontal = "─",
               .vertical = "│"},
    .rule = "─",
    .pointer = "▸",
    .radio_on = "(•)",
    .radio_off = "( )",
    .check_on = "[✓]",
    .check_off = "[ ]",
    .ellipsis = "…",
    .dropdown = "▾",
    .chevron = "›",
    .dot = "·",
    .times = "×",
    .divider = "│",
    .bar_full = "█",
    .bar_empty = "░",
    .thumb = "█",
    .spinner = 15,  // ⠋ ⠙ ⠹ ⠸ ⠼ ⠴ ⠦ ⠧ ⠇ ⠏
    .up_down = "↑↓",
    .left_right = "←→",
    // @bodyshell:if component:plan
    .waiting = "○",
    .running = "●",
    .done = "✓",
    .failed = "✗",
    .cancelled = "–",
    // @bodyshell:end
    // @bodyshell:if component:code-block
    .caret = "▍",
    // @bodyshell:end
    // @bodyshell:if component:conversation
    .below = "↓",
    // @bodyshell:end
};

inline constexpr Symbols kAscii{
    .border = {.top_left = "+",
               .top_right = "+",
               .bottom_left = "+",
               .bottom_right = "+",
               .horizontal = "-",
               .vertical = "|"},
    .rule = "-",
    .pointer = ">",
    .radio_on = "(*)",
    .radio_off = "( )",
    .check_on = "[x]",
    .check_off = "[ ]",
    .ellipsis = "...",
    .dropdown = "v",
    .chevron = ">",
    .dot = "-",
    .times = "x",
    .divider = "|",
    .bar_full = "#",
    .bar_empty = "-",
    .thumb = "#",
    .spinner = 2,  // | / - and a backslash
    .up_down = "Up/Down",
    .left_right = "Left/Right",
    // @bodyshell:if component:plan
    .waiting = "o",
    .running = "*",
    .done = "+",
    .failed = "x",
    .cancelled = "-",
    // @bodyshell:end
    // @bodyshell:if component:code-block
    .caret = "_",
    // @bodyshell:end
    // @bodyshell:if component:conversation
    .below = "v",
    // @bodyshell:end
};

}  // namespace app
