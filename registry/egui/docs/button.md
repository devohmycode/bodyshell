# Button

A button that runs an action: egui's Button in the theme for the secondary look, and from src/widgets/button.rs the accent (primary), quiet and danger looks, an icon with its text and an icon alone with its accessible name and tooltip; disabled with add_enabled; Enter and Space press it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/button.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/button.rs`
- the components it uses: [tooltip](tooltip.md)
- `mod button;` in `src/widgets.rs`
- `pub use button::{accent_button, danger_button, icon_button, icon_text_button, quiet_button};` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 161:

```rust
widgets::card(ui, look, |ui| {
    ui.horizontal_wrapped(|ui| {
        if ui.button(tr("Standard")).clicked() {
            state.last_action = Some(tr_key("Standard"));
        }
        if widgets::accent_button(ui, look, tr("Accent")).clicked() {
            state.last_action = Some(tr_key("Accent"));
        }
        if widgets::danger_button(ui, look, tr("Delete")).clicked() {
            state.last_action = Some(tr_key("Delete"));
        }
        if widgets::quiet_button(ui, look, tr("Quiet")).clicked() {
            state.last_action = Some(tr_key("Quiet"));
        }
        ui.add_enabled(false, egui::Button::new(tr("Unavailable")));
    });
    ui.horizontal_wrapped(|ui| {
        if widgets::icon_text_button(ui, look, Icon::Add, tr("New item")).clicked() {
            state.last_action = Some(tr_key("New item"));
        }
        // (an icon alone: its name is read by assistive technology, and shown in its tooltip)
        if widgets::icon_button(ui, look, Icon::Search, tr("Search")).clicked() {
            state.last_action = Some(tr_key("Search"));
        }
    });
    let action = match state.last_action {
        Some(name) => tr_with("Last action: {action}", &[("action", &tr(name))]),
        None => tr("No action yet").to_string(),
    };
    ui.label(RichText::new(action).color(look.p.text_muted));
});
```
