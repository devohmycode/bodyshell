# Approval

An approval: a card where the agent asks before a tool runs, with the tool, what it would touch, the risk and three choices, Allow once, Always allow and Deny, in the warning colour (the danger colour for a high risk).

## Installing

```bash
npx create-bodyshell add approval                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/approval.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/approval.cpp`
- `src/agent/approval.hpp`
- the components it uses: [agent-model](agent-model.md)
- 7 texts in `src/i18n/en.hpp`
- 7 texts in `src/i18n/fr.hpp`
- `src/agent/approval.cpp` in `cmake/Components.cmake`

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
