# Code block

A code block: the name of its language above it, then its lines with their numbers; a line too long for the area is cut with an ellipsis, and nothing scrolls sideways.

## Installing

```bash
npx create-bodyshell add code-block                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/code-block.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/code_block.cpp`
- `src/agent/code_block.hpp`
- the components it uses: [agent-model](agent-model.md)
- `src/agent/code_block.cpp` in `cmake/Components.cmake`
- `/// The end of a text still arriving.` in `src/theme/symbols.hpp`
- `std::string_view caret;` in `src/theme/symbols.hpp`
- `.caret = "▍",` in `src/theme/symbols.hpp`
- `.caret = "_",` in `src/theme/symbols.hpp`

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
