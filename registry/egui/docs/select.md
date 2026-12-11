# Select

One choice from a drop-down list: widgets::select, egui's ComboBox, which opens with a click, Enter, Space or Alt+Down, moves with the arrows and by the first letters typed, and closes with Escape without changing the value.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/select.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/select.rs`
- `mod select;` in `src/widgets.rs`
- `pub use select::select;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 281:

```rust
widgets::setting(ui, look, tr("Combo box"), tr("One choice in a list that opens"), |ui| {
    widgets::select(ui, "status", tr("Status"), &STATUSES.map(tr), &mut state.status);
});
```
