# Diff

A change to a file: its path, `+2 -1`, then its lines with their numbers, `+` before an added line and `-` before a removed one, so that it reads the same without colours.

## Installing

```bash
npx create-bodyshell add diff                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/diff.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/diff.rs`
- the components it uses: [agent-model](agent-model.md)
- `pub mod diff;` in `src/agent/mod.rs`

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
