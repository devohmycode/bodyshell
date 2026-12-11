# Slider

A value within a range: widgets::slider, egui's Slider with a step, moved with the mouse, the arrow keys, Page Up and Page Down, Home and End; the gallery shows its value under it.

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/slider.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/slider.rs`
- `mod slider;` in `src/widgets.rs`
- `pub use slider::slider;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 289:

```rust
widgets::slider(ui, &mut state.volume, 0.0..=100.0, 1.0, tr("Volume"));
```
