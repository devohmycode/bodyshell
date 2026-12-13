# Conversation

The conversation: the turns one under the other in a view that scrolls, which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below.

## Installing

```bash
npx create-bodyshell add conversation                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/conversation.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/conversation.cpp`
- `src/agent/conversation.hpp`
- the components it uses: [message](message.md)
- 1 text in `src/i18n/en.hpp`
- 1 text in `src/i18n/fr.hpp`
- `src/agent/conversation.cpp` in `cmake/Components.cmake`
- `/// Something new below, in the conversation.` in `src/theme/symbols.hpp`
- `std::string_view below;` in `src/theme/symbols.hpp`
- `.below = "↓",` in `src/theme/symbols.hpp`
- `.below = "v",` in `src/theme/symbols.hpp`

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
