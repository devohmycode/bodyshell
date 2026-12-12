# Code block

A code block: the name of its language above it, then its lines with their numbers; a line too long for the area is cut with an ellipsis, and nothing scrolls sideways.

## Installing

```bash
npx create-bodyshell add code-block                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/code-block.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/code_block.rs`
- the components it uses: [agent-model](agent-model.md)
- `pub mod code_block;` in `src/agent/mod.rs`
- `/// The end of a text still arriving.` in `src/symbols.rs`
- `pub caret: &'static str,` in `src/symbols.rs`
- `caret: "▍",` in `src/symbols.rs`
- `caret: "_",` in `src/symbols.rs`
- `ASCII.caret,` in `src/symbols.rs`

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
