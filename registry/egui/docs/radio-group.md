# Radio group

One choice among a few, all in sight: widgets::radio buttons in a widgets::Choices group, one stop of Tab, where the choice follows the arrow keys, Home and End; widgets::swatch, a colour picked as a radio button.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/radio-group.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/radio.rs`
- `mod radio;` in `src/widgets.rs`
- `pub use radio::{radio, swatch};` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 270:

```rust
widgets::setting_wide(ui, look, tr("Radio buttons"), tr("One choice among a few"), |ui| {
    let chosen = Density::ALL.iter().position(|choice| *choice == state.density);
    let mut group = widgets::Choices::new(ui, widgets::Arrows::All, Density::ALL.len(), chosen);
    for (i, choice) in Density::ALL.into_iter().enumerate() {
        if group.picked(i, &widgets::radio(ui, group.sense(i), state.density == choice, choice.label())) {
            state.density = choice;
        }
    }
});
```
