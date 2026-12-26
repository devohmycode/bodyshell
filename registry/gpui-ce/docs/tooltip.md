# Tooltip

A short text about a control, on hover and on keyboard focus after a short delay; Escape hides it (`tooltip_button`, `explained` for a control of your own, `tip` for a long text, and GPUI Kit's `Tooltip` on every icon button).

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/tooltip.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/tooltip.rs`
- `mod tooltip;` in `src/controls.rs`
- `pub use tooltip::{explained, tip, tooltip_button};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 306:

```rust
let tip = controls::tooltip_button("demo-tip", p, L::Info, tr("A tooltip: on hover, and on keyboard focus"), press(cx, tr_key("Tooltip")), window, cx);
let tooltip = controls::card(p, L::MessageSquare, tr("Tooltip"), Some(tr("Point at the button, or reach it with Tab; Escape hides the tooltip")), tip);
```
