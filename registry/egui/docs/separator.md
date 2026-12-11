# Separator

A line between groups: egui's separator, horizontal in a column and vertical in a row, in the theme's border colour. egui's own widget in the base's theme: it brings no file.

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/separator.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/pages/gallery.rs`, line 541:

```rust
widgets::card(ui, look, |ui| {
    ui.label(tr("Above the line"));
    ui.separator();
    ui.horizontal(|ui| {
        ui.label(tr("Left"));
        ui.separator();
        ui.label(tr("Right"));
    });
});
```
