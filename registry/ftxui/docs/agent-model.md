# Agent model

What the agent components share: the conversation as plain data and Conversation::apply, the pure function that applies an event to it, the Source a real agent implements, and the rows and context the components draw with.

## Installing

```bash
npx create-bodyshell add agent-model                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/agent-model.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/events.cpp`
- `src/agent/events.hpp`
- `src/agent/rows.cpp`
- `src/agent/rows.hpp`
- `src/agent/source.hpp`
- `src/agent/events.cpp` in `cmake/Components.cmake`
- `src/agent/rows.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/agent.cpp`, line 112:

```cpp
/// An event arrives: the conversation takes it; an approval takes the focus, unless Always allow answers it.
void AgentPage::receive(agent::Event event, agent::Time at) {
  std::optional<std::pair<std::string, std::string>> asks;
  if (const auto* question = std::get_if<agent::event::Approval>(&event)) {
    asks = std::pair{question->id, question->tool};
  }
  conversation.apply(event, at);
  view.arrived();
  if (asks) {
    if (always.contains(asks->second)) {
      answer(asks->first, Answer::Always, at);
    } else {
      part = Part::Approval;
      choice = 0;
      asks_focus_ = true;
    }
  }
  if (part == Part::Approval && conversation.pending() == nullptr) {
    part = Part::Composer;
  }
}
```
