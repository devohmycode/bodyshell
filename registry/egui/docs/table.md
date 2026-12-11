# Table

Rows and columns under a header that stays in sight while the rows scroll: widgets::table on egui_extras' TableBuilder. A column's name sorts the rows by it, then the other way; a row is selected with a click, and with the arrows, Home and End once the rows have the focus.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/table.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/table.rs`
- the crate `egui_extras` =0.38.0
- `mod table;` in `src/widgets.rs`
- `pub use table::{TableState, table};` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 318:

```rust
widgets::card(ui, look, |ui| {
    let columns = FILE_COLUMNS.map(tr);
    let rows: Vec<Vec<String>> = FILES
        .iter()
        .map(|(name, kind, size, changed)| {
            vec![name.to_string(), tr(kind).to_string(), size.to_string(), changed.to_string()]
        })
        .collect();
    widgets::table(ui, look, tr("Files"), &columns, &rows, &mut state.files);
    let selected = match state.files.selected {
        Some(row) => tr_with("Selected file: {file}", &[("file", &FILES[row].0)]),
        None => tr("No file selected").to_string(),
    };
    ui.label(RichText::new(selected).color(look.p.text_muted));
});
```
