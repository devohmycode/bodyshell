# List

A list of rows, one selected in the accent: widgets::list, a list box that scrolls, one stop of Tab, whose selection follows the arrow keys, Home, End and the first letters typed, and whose row opens with Enter or a double click.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/list.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/list.rs`
- `mod list;` in `src/widgets.rs`
- `pub use list::list;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 301:

```rust
widgets::card(ui, look, |ui| {
    let rows = FOLDERS.map(tr);
    let listed = ui.scope(|ui| {
        ui.set_max_width(260.0);
        widgets::list(ui, look, tr("Folders"), &rows, &mut state.folder)
    });
    // Enter or a double click opens a folder: here a toast says which
    if let Some(row) = listed.inner {
        state.toasts.push(Tone::Information, tr_with("Opened: {folder}", &[("folder", &rows[row])]), None);
    }
    let selected = tr_with("Selected: {folder}", &[("folder", &rows[state.folder])]);
    ui.label(RichText::new(selected).color(look.p.text_muted));
});
```
