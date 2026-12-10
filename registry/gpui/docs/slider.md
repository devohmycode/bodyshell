# Slider

A value within a range, by steps of one, its value beside it: a press, a drag, the arrows, Page Up and Page Down, Home and End move it.

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/slider.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/slider.rs`
- `mod slider;` in `src/controls.rs`
- `pub use slider::slider;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 186:

```rust
let slider_apply = {
    let shell = cx.entity().downgrade();
    move |value: u8, cx: &mut App| {
        let _ = shell.update(cx, |this, cx| {
            this.demo.level = value;
            cx.notify();
        });
    }
};
let slider = controls::slider("demo-slider", p, level, 100, slider_apply, cx);
page.push(controls::card(p, L::Contrast, tr("Slider"), Some(&tr_with("Value: {level}%. The arrows move it by 1, Page Up and Page Down by 10.", &[("level", &level)])), slider));
```
