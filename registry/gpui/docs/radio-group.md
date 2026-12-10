# Radio group

One choice among a few, all in sight: one stop for Tab, the arrows move the choice, a press picks one.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/radio-group.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/radio_group.rs`
- `mod radio_group;` in `src/controls.rs`
- `pub use radio_group::radio_group;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 176:

```rust
let radios = controls::radio_group("demo-radio", p, RADIO_LABELS.iter().map(|l| SharedString::from(tr(l))).collect(), radio, choose(cx, |this, i| this.demo.radio = i), cx);
page.push(controls::card(p, L::MousePointerClick, tr("Radio buttons"), Some(tr("One choice among a few; the arrows move it")), radios));
```
