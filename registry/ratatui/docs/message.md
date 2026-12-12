# Message

A message: one turn, the speaker's name on its own line, then its blocks in the order they came (text, reasoning, plan, tool calls), indented by two columns.

## Installing

```bash
npx create-bodyshell add message                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/message.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/message.rs`
- the components it uses: [plan](plan.md), [reasoning](reasoning.md), [streaming](streaming.md), [tool-call](tool-call.md)
- 2 texts in `locales/fr.toml`
- `pub mod message;` in `src/agent/mod.rs`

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
