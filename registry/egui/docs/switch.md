# Switch

An on or off applied at once: widgets::switch, read by assistive technology as a switch that is on or off; a click on it or its label, Space or Enter flips it.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/switch.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/switch.rs`
- `mod switch;` in `src/widgets.rs`
- `pub use switch::switch;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 265:

```rust
widgets::setting(ui, look, tr("Switch"), tr("A setting with two states"), |ui| {
    widgets::switch(ui, look, &mut state.notifications, tr("Notifications"));
});
```
