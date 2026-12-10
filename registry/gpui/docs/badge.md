# Badge

A small label or count: neutral, accent, success, warning and danger looks.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/badge.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/badge.rs`
- `mod badge;` in `src/controls.rs`
- `pub use badge::{badge, badge_of, chip};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 349:

```rust
page.push(
    controls::panel(p)
        .child(
            h_flex()
                .flex_wrap()
                .gap_2()
                .items_center()
                .child(controls::badge_of(p, Tone::Neutral, tr("Draft")))
                .child(controls::badge_of(p, Tone::Accent, tr("New")))
                .child(controls::badge_of(p, Tone::Success, tr("Paid")))
                .child(controls::badge_of(p, Tone::Warning, tr("Due soon")))
                .child(controls::badge_of(p, Tone::Danger, tr("Overdue")))
                .child(controls::badge(p, "3"))
                .child(controls::chip(p, tr("Label"))),
        )
        .into_any_element(),
);
```
