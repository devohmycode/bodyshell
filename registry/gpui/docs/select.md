# Drop-down list

One choice from a drop-down list that stays inside the window: Enter, Space or Alt+Down open it, the arrows and the first letters move in it, Enter chooses, Escape closes it and keeps the value.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/select.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/popup.rs`
- `src/controls/select.rs`
- `mod popup;` in `src/controls.rs`
- `pub use popup::Choice;` in `src/controls.rs`
- `mod select;` in `src/controls.rs`
- `pub use select::dropdown;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 181:

```rust
let dropdown = controls::dropdown("demo-dropdown", p, choice, DROPDOWN_LABELS.iter().map(|l| SharedString::from(tr(l))).collect(), choose(cx, |this, i| this.demo.choice = i), cx);
page.push(controls::card(p, L::Menu, tr("Dropdown list"), Some(tr("One choice in a list: Enter, Space or Alt+Down open it, the arrows and the first letters move in it")), dropdown));
```
