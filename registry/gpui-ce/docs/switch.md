# Switch

An on or off applied at once, read as a switch by assistive technology; its label flips it too (`switch`, `switch_labeled`).

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/switch.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/switch.rs`
- `mod switch;` in `src/controls.rs`
- `pub use switch::{switch, switch_labeled};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 142:

```rust
let switch = controls::card(
    p,
    L::Zap,
    tr("Switch"),
    Some(tr("A setting applied at once; its label flips it too")),
    controls::switch_labeled("demo-switch", p, switch_on, if switch_on { tr("On") } else { tr("Off") }, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on)),
);
```
