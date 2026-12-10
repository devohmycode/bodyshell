# Agent look

What the agent components share: Zeron's palette of hues, an agent's states with their icon, dot and pill, the code's wash and face, key hints and figures (`look::hue`, `look::status_pill`, `look::mono`).

## Installing

```bash
npx create-bodyshell add agent-look                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/agent-look.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/ai/look.rs`
- `src/ai/mod.rs`
- the components it uses: [spinner](spinner.md)
- 8 texts in `locales/fr.toml`
- `pub mod look;` in `src/ai/mod.rs`

## Example

From `src/pages/chat.rs`, line 110:

```rust
.child(look::status_pill("session-state", p, if working { Status::Working } else { Status::Approval }))
```
