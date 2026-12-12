# Status line

The status line under the composer: the model's name, the context used over its limit with a percentage (in the warning colour from 80 %, the danger colour from 95 %), and what the agent is doing.

## Installing

```bash
npx create-bodyshell add status-line                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/status-line.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/status_line.rs`
- the components it uses: [agent-model](agent-model.md)
- 8 texts in `locales/fr.toml`
- `pub mod status_line;` in `src/agent/mod.rs`

## Example

From `src/pages/agent.rs`, line 334:

```rust
status_line::line(&page.conversation, t).render(Rect::new(area.x, rule + 1 + field, area.width, 1), buf);
```
