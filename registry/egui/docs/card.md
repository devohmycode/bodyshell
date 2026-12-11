# Card

A framed group in the theme's surface colour: widgets::card, holding a title (widgets::caption), content and actions; widgets::setting and setting_wide lay a setting out on a card.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/card.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/card.rs`
- `mod card;` in `src/widgets.rs`
- `pub use card::{caption, card, setting, setting_wide};` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 531:

```rust
widgets::card(ui, look, |ui| {
    ui.scope(|ui| widgets::caption(ui, look, tr("Weekly report"), tr("Every Monday morning")));
    ui.label(tr("The figures of the week, sent to the whole team."));
    ui.horizontal(|ui| {
        _ = widgets::accent_button(ui, look, tr("Open"));
        _ = widgets::quiet_button(ui, look, tr("Later"));
    });
});
```
