# Agent demo

A Source that plays a sample exchange from a script (reasoning, a plan, three tool calls, one of which asks first), so that a conversation is alive before a real agent is plugged in; its sample is in English only.

## Installing

```bash
npx create-bodyshell add agent-demo                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/agent-demo.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/demo.rs`
- the components it uses: [agent-model](agent-model.md)
- `pub mod demo;` in `src/agent/mod.rs`

## Example

From `src/pages/agent.rs`, line 73:

```rust
pub fn new(now: Instant) -> Self {
    Self::with_source(Box::new(Demo::default()), demo::MODEL, demo::LIMIT, now)
}
```
