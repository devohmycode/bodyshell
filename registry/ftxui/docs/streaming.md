# Streaming text

Streaming text: an answer that arrives in pieces, wrapped at the width of the area, with a `▍` mark at its end while it comes; the code between two ``` fences is drawn as a code block.

## Installing

```bash
npx create-bodyshell add streaming                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/streaming.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/streaming.cpp`
- `src/agent/streaming.hpp`
- the components it uses: [code-block](code-block.md)
- `src/agent/streaming.cpp` in `cmake/Components.cmake`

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
