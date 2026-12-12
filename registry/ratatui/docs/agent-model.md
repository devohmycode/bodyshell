# Agent model

What the agent components share: the conversation as plain data and Conversation::apply, the pure function that applies an event to it, the Source a real agent implements, and the rows and context the components draw with.

## Installing

```bash
npx create-bodyshell add agent-model                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/agent-model.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/agent/events.rs`
- `src/agent/mod.rs`

## Example

From `src/pages/agent.rs`, line 172:

```rust
fn send(app: &mut App) {
    let at = app.agent.clock(app.now);
    let page = &mut app.agent;
    if page.composer.text.trim().is_empty() {
        return;
    }
    let text = page.composer.take();
    page.conversation.apply(Event::Message { who: Who::You, text: text.clone() }, at);
    page.source.send(&text, at);
    page.view.end();
}
```
