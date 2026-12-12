# Conversation

The conversation: the turns one under the other in a view that scrolls (View), which follows the latest line while the reader is at the bottom and marks `↓ new` when something arrives below.

## Installing

```bash
npx create-bodyshell add conversation                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/conversation.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/conversation.rs`
- the components it uses: [message](message.md)
- 1 text in `locales/fr.toml`
- `pub mod conversation;` in `src/agent/mod.rs`
- `/// Something new below, in the conversation.` in `src/symbols.rs`
- `pub below: &'static str,` in `src/symbols.rs`
- `below: "↓",` in `src/symbols.rs`
- `below: "v",` in `src/symbols.rs`
- `ASCII.below,` in `src/symbols.rs`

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
