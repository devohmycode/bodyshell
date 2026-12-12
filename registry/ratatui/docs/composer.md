# Composer

The composer: the field where a message is written, after its prompt mark `>`, with a placeholder while it is empty; one row, growing to five as lines are added, and ↑ in an empty composer brings back the last message sent.

## Installing

```bash
npx create-bodyshell add composer                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/composer.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/composer.rs`
- the components it uses: [agent-model](agent-model.md)
- `pub mod composer;` in `src/agent/mod.rs`

## Example

From `src/pages/agent.rs`, line 325:

```rust
let notice = match page.conversation.activity {
    Activity::WaitingApproval => Some(format!("{}{}", tr("Waiting for your answer"), t.sym.ellipsis)),
    activity if !activity.takes_text() => Some(String::new()),
    _ => None,
};
let placeholder = tr("Write a message; the demo plays a sample exchange");
page.composer.render(composer, buf, t, focused && page.part == Part::Composer, notice.as_deref(), placeholder);
```
