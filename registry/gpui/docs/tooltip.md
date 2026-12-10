# Tooltip

A short text about a control, shown after a short delay on hover and when the keys bring the focus to the control; Escape hides it. It names an icon button. gpui-component's Tooltip, dressed in the palette.

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/tooltip.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/tooltip.rs`
- `mod tooltip;` in `src/controls.rs`
- `pub use tooltip::{focusable, tooltip_on_hover, with_tooltip};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 282:

```rust
page.push(controls::card(
    p,
    L::Info,
    tr("Tooltip"),
    Some(tr("Point at the button or reach it with Tab: its name shows after a short delay, and Escape hides it")),
    controls::icon_button("demo-tip", p, L::Info, tr("A short text about the control"), press(cx, tr_key("Tooltip")), cx),
));
```
