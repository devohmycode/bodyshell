# Plan

The plan: the agent's task list with a count, `Plan 1/3`, then each task with its state mark: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII).

## Installing

```bash
npx create-bodyshell add plan                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/plan.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/plan.rs`
- the components it uses: [agent-model](agent-model.md)
- 1 text in `locales/fr.toml`
- `pub mod plan;` in `src/agent/mod.rs`
- `/// The state of a task or a tool call: waiting, running, done, failed, cancelled.` in `src/symbols.rs`
- `pub states: [&'static str; 5],` in `src/symbols.rs`
- `states: ["○", "●", "✓", "✗", "–"],` in `src/symbols.rs`
- `states: ["o", "*", "+", "x", "-"],` in `src/symbols.rs`
- `ASCII.states[0],` in `src/symbols.rs`
- `ASCII.states[1],` in `src/symbols.rs`
- `ASCII.states[2],` in `src/symbols.rs`
- `ASCII.states[3],` in `src/symbols.rs`
- `ASCII.states[4],` in `src/symbols.rs`

## Example

From `src/pages/agent.rs`, line 309:

```rust
let ctx = Ctx {
    t,
    width: area.width,
    now,
    selected: (focused && page.part == Part::Conversation).then_some(page.selected),
    choice: (focused && page.part == Part::Approval).then_some(page.choice),
};
let rows = conversation::rows(&page.conversation, &ctx);
let reveal =
    std::mem::take(&mut page.reveal).then(|| rows.iter().enumerate().filter(|(_, r)| r.fold.is_some()).nth(page.selected).map(|(i, _)| i)).flatten();
page.view.render(conversation, buf, &rows, t, reveal);
```
