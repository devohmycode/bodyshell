# Composer

Where a prompt is written: files with @ and commands or skills with /, in a panel the arrows move in; chips in its footer, and the model and effort picker (`composer::token_at`, `composer::mention_panel`, `composer::model_picker`).

## Installing

```bash
npx create-bodyshell add composer                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/composer.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/ai/composer.rs`
- the components it uses: [agent-look](agent-look.md), [provider-identity](provider-identity.md), [tabs](tabs.md)
- 33 texts in `locales/fr.toml`
- `pub mod composer;` in `src/ai/mod.rs`

## Example

From `src/pages/chat.rs`, line 384:

```rust
Some(composer::model_picker(
    p,
    ai.model,
    ai.effort,
    colored,
    move |i, _, cx| {
        let _ = shell.update(cx, |this, cx| {
            this.ai.model = i;
            cx.notify();
        });
    },
    move |i, _, cx| {
        let _ = shell2.update(cx, |this, cx| {
            this.ai.effort = i;
            cx.notify();
        });
    },
))
```
