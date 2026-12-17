# Tool call

A tool call: one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code). While it waits for an answer, it is drawn as its approval.

## Installing

```bash
npx create-bodyshell add tool-call                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/tool-call.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/tool_call.cpp`
- `src/agent/tool_call.hpp`
- the components it uses: [approval](approval.md), [code-block](code-block.md), [diff](diff.md), [plan](plan.md)
- 5 texts in `src/i18n/en.hpp`
- 5 texts in `src/i18n/fr.hpp`
- `src/agent/tool_call.cpp` in `cmake/Components.cmake`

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
