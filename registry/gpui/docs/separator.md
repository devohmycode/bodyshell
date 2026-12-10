# Separator

A line between groups, across or upright. gpui-component's Separator, in the palette's divider colour.

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/separator.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/separator.rs`
- `mod separator;` in `src/controls.rs`
- `pub use separator::separator;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 393:

```rust
page.push(
    controls::panel(p)
        .child(div().text_sm().child(tr("Above the line")))
        .child(controls::separator(p, false))
        .child(
            h_flex()
                .h(px(24.))
                .gap_3()
                .items_center()
                .text_sm()
                .child(tr("Left"))
                .child(controls::separator(p, true))
                .child(tr("Middle"))
                .child(controls::separator(p, true))
                .child(tr("Right")),
        )
        .into_any_element(),
);
```
