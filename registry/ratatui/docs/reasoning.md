# Reasoning

The reasoning: `Thinking… 3 s` while the model thinks, then folded as `▸ Thought for 4 s`; unfolded, its text under it, in muted text.

## Installing

```bash
npx create-bodyshell add reasoning                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/reasoning.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/reasoning.rs`
- the components it uses: [agent-model](agent-model.md)
- 2 texts in `locales/fr.toml`
- `pub mod reasoning;` in `src/agent/mod.rs`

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
