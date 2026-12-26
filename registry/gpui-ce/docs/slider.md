# Slider

A value within a range, by steps: the mouse, the arrows, Page Up and Page Down, Home and End (`slider`).

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/slider.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/slider.rs`
- `mod slider;` in `src/controls.rs`
- `pub use slider::{slider, slider_draft, slider_on_release};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 214:

```rust
let level_to = {
    let shell = cx.entity().downgrade();
    move |value: u8, cx: &mut App| {
        let _ = shell.update(cx, |this, cx| {
            this.demo.level = value;
            cx.notify();
        });
    }
};
let slider = controls::slider("demo-slider", p, level, 100, level_to, cx);
let slider = controls::card(p, L::Contrast, tr("Slider"), Some(&tr_with("Value: {level}%. The arrows, Page Up and Page Down, Home and End move it.", &[("level", &level)])), slider);
```
