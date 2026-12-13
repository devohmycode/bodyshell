# Agent demo

A Source that plays a sample exchange from a script (reasoning, a plan, three tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only.

## Installing

```bash
npx create-bodyshell add agent-demo                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/agent-demo.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/demo.cpp`
- `src/agent/demo.hpp`
- the components it uses: [agent-model](agent-model.md)
- `src/agent/demo.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/agent.cpp`, line 35:

```cpp
AgentPage::AgentPage(Shell& shell)
    : Page(shell, PageId::Agent),
      conversation(std::string(agent::demo::kModel), agent::demo::kLimit),
      source_(std::make_unique<agent::demo::Demo>()) {}
```
