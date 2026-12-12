# Tool call

A tool call: one line with its state mark, the tool's name, a summary of its arguments and its duration; unfolded, its arguments and its result (a text of twelve lines at most, a diff or code); while it waits, its approval.

## Installing

```bash
npx create-bodyshell add tool-call                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/tool-call.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/tool_call.rs`
- the components it uses: [approval](approval.md), [code-block](code-block.md), [diff](diff.md), [plan](plan.md)
- 5 texts in `locales/fr.toml`
- `pub mod tool_call;` in `src/agent/mod.rs`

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
