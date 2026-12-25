# Conversation

A session with an agent: the person's bubble with its mentions, the thinking, the tools it ran and their output, changes to accept or reject, a command to approve, delegated sub-agents, the working line, a reply's actions and an artifact's card (`chat::approval`, `chat::activity`, `chat::changes`).

## Installing

```bash
npx create-bodyshell add conversation                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/conversation.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/ai/chat.rs`
- the components it uses: [agent-look](agent-look.md), [button](button.md), [provider-identity](provider-identity.md), [spinner](spinner.md), [tree](tree.md)
- 28 texts in `locales/fr.toml`
- `pub mod chat;` in `src/ai/mod.rs`

## Example

From `src/pages/chat.rs`, line 321:

```rust
chat::approval(p, pr, "git push origin migration-api", tr("Pushing the branch publishes it to the shared repository: the agent asks first."), ai.leave, colored, {
    let shell = cx.entity().downgrade();
    move |leave, _, cx| {
        let _ = shell.update(cx, |this, cx| {
            this.ai.leave = leave;
            cx.notify();
        });
    }
}),
```
