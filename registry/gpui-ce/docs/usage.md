# Usage

How much of a plan or a context is used: a meter with its pace, a quota card and banner, a ring, turning amber then red as it fills (`usage::meter`, `usage::meter_card`, `usage::context_ring`).

## Installing

```bash
npx create-bodyshell add usage                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/usage.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/ai/usage.rs`
- the components it uses: [agent-look](agent-look.md), [provider-identity](provider-identity.md)
- 3 texts in `locales/fr.toml`
- `pub mod usage;` in `src/ai/mod.rs`

## Example

From `src/pages/providers.rs`, line 83:

```rust
out.push(h_flex().w_full().gap_3().flex_wrap().children(windows.iter().map(|w| usage::meter_card(p, w, calm))).into_any_element());
```
