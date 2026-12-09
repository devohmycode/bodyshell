# Check box

On, off or mixed, its label toggles it too; Space ticks it (`checkbox`, `checkbox_of`).

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/checkbox.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/checkbox.rs`
- `mod checkbox;` in `src/controls.rs`
- `pub use checkbox::{Check, checkbox, checkbox_of};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 124:

```rust
let all = match parts {
    [true, true] => Check::On,
    [false, false] => Check::Off,
    _ => Check::Mixed,
};
let checkboxes = controls::panel(p)
    .child(controls::checkbox_of("demo-check-all", p, all, tr("Notify me"), act(cx, move |this, _| this.demo.parts = if all == Check::On { [false, false] } else { [true, true] })))
    .child(
        v_flex()
            .pl_6()
            .gap_2()
            .child(controls::checkbox("demo-check-mail", p, parts[0], tr("By e-mail"), act(cx, |this, _| this.demo.parts[0] = !this.demo.parts[0])))
            .child(controls::checkbox("demo-check-desktop", p, parts[1], tr("On the desktop"), act(cx, |this, _| this.demo.parts[1] = !this.demo.parts[1]))),
    )
    .child(controls::checkbox("demo-check", p, checked, tr("Remind me"), act(cx, |this, _| this.demo.checked = !this.demo.checked)));
```
