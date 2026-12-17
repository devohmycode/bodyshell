# Status line

The status line under the composer: the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing.

## Installing

```bash
npx create-bodyshell add status-line                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/status-line.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/status_line.cpp`
- `src/agent/status_line.hpp`
- the components it uses: [agent-model](agent-model.md)
- 8 texts in `src/i18n/en.hpp`
- 8 texts in `src/i18n/fr.hpp`
- `src/agent/status_line.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/agent.cpp`, line 376:

```cpp
agent::element(agent::status_line::line(conversation, t, shell_.lang())),
```
