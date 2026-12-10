# Drop-down list

One value from a glass list: Enter, Space or Alt+Down opens it, the arrows and the first letters move in it, Escape closes it without a change (`dropdown`).

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/select.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/popup.rs`
- `src/controls/select.rs`
- `mod popup;` in `src/controls.rs`
- `mod select;` in `src/controls.rs`
- `pub use select::dropdown;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 162:

```rust
let dropdown = controls::dropdown("demo-dropdown", p, choice, DROPDOWN_LABELS.iter().map(|l| SharedString::from(tr(l))).collect(), pick(cx, |this, i: usize| this.demo.choice = i), cx);
let select = controls::card(p, L::Menu, tr("Drop-down list"), Some(tr("Enter, Space or Alt+Down opens it; the arrows and the first letters move in it")), dropdown);
```
