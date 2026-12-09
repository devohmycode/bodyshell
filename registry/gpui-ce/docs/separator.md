# Separator

A hairline between groups, across or down (`separator`, `separator_vertical`).

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/separator.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/separator.rs`
- `mod separator;` in `src/controls.rs`
- `pub use separator::{separator, separator_vertical};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 325:

```rust
let separators = controls::panel(p)
    .child(div().text_sm().child(tr("Above the line")))
    .child(controls::separator(p))
    .child(
        h_flex()
            .gap_3()
            .items_center()
            .text_sm()
            .child(tr("Left"))
            .child(controls::separator_vertical(p))
            .child(tr("Middle"))
            .child(controls::separator_vertical(p))
            .child(tr("Right")),
    );
```
