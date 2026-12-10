# Switch

An on or off applied at once, its state in words beside it and for assistive technology. Space flips it, and its label too when it has one.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/switch.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/switch.rs`
- 2 texts in `locales/fr.toml`
- `mod switch;` in `src/controls.rs`
- `pub use switch::{labelled_switch, switch};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 171:

```rust
page.push(controls::card(p, L::Zap, tr("Switch"), Some(tr("A setting applied at once")), controls::switch("demo-switch", p, switch_on, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on))));
page.push(controls::panel(p).child(controls::labelled_switch("demo-sounds", p, tr("Sounds"), switch_on, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on))).into_any_element());
```
