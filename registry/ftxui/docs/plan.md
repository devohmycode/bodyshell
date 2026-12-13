# Plan

The plan: the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII).

## Installing

```bash
npx create-bodyshell add plan                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/plan.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/plan.cpp`
- `src/agent/plan.hpp`
- the components it uses: [agent-model](agent-model.md)
- 1 text in `src/i18n/en.hpp`
- 1 text in `src/i18n/fr.hpp`
- `src/agent/plan.cpp` in `cmake/Components.cmake`
- `/// The state of a task or a tool call, in a plan.` in `src/theme/symbols.hpp`
- `std::string_view waiting;` in `src/theme/symbols.hpp`
- `std::string_view running;` in `src/theme/symbols.hpp`
- `std::string_view done;` in `src/theme/symbols.hpp`
- `std::string_view failed;` in `src/theme/symbols.hpp`
- `std::string_view cancelled;` in `src/theme/symbols.hpp`
- `.waiting = "○",` in `src/theme/symbols.hpp`
- `.running = "●",` in `src/theme/symbols.hpp`
- `.done = "✓",` in `src/theme/symbols.hpp`
- `.failed = "✗",` in `src/theme/symbols.hpp`
- `.cancelled = "–",` in `src/theme/symbols.hpp`
- `.waiting = "o",` in `src/theme/symbols.hpp`
- `.running = "*",` in `src/theme/symbols.hpp`
- `.done = "+",` in `src/theme/symbols.hpp`
- `.failed = "x",` in `src/theme/symbols.hpp`
- `.cancelled = "-",` in `src/theme/symbols.hpp`

## Example

From `src/pages/agent.cpp`, line 306:

```cpp
agent::Rows rows = agent::conversation::rows(conversation, c);
std::optional<int> reveal;
if (std::exchange(reveal_, false)) {
  for (std::size_t i = 0; i < rows.size(); ++i) {
    if (rows[i].fold == selected) {
      reveal = static_cast<int>(i);
      break;
    }
  }
}
ftxui::Element talk = view.element(rows, height - field - 2, c, reveal) | ftxui::reflect(conversation_box_);
```
