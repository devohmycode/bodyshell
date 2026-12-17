# Message

A message: one turn, the speaker's name on its own line, then its blocks in the order they came (text, reasoning, plan, tool calls), indented by two columns.

## Installing

```bash
npx create-bodyshell add message                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/message.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/message.cpp`
- `src/agent/message.hpp`
- the components it uses: [plan](plan.md), [reasoning](reasoning.md), [streaming](streaming.md), [tool-call](tool-call.md)
- 2 texts in `src/i18n/en.hpp`
- 2 texts in `src/i18n/fr.hpp`
- `src/agent/message.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/agent.cpp`, line 335:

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
