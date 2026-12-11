# Badge

A small label or count: widgets::badge, with neutral, accent, success, warning and danger tones, readable on its own tint.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/badge.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/badge.rs`
- `mod badge;` in `src/widgets.rs`
- `pub use badge::{BadgeTone, badge};` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 499:

```rust
widgets::card(ui, look, |ui| {
    ui.horizontal_wrapped(|ui| {
        widgets::badge(ui, look, BadgeTone::Neutral, tr("Archived"));
        widgets::badge(ui, look, BadgeTone::Accent, tr("New"));
        widgets::badge(ui, look, BadgeTone::Success, tr("Paid"));
        widgets::badge(ui, look, BadgeTone::Warning, tr("Late"));
        // (a count)
        widgets::badge(ui, look, BadgeTone::Danger, "3");
    });
});
```
