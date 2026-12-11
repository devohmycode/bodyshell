# Collapsible

A header that shows or hides what is under it: egui's CollapsingHeader, opened and closed with a click, Enter or Space, and read by assistive technology as expanded or collapsed. egui's own widget in the base's theme: it brings no file.

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/collapsible.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/pages/gallery.rs`, line 552:

```rust
widgets::card(ui, look, |ui| {
    egui::CollapsingHeader::new(tr("Advanced options")).id_salt("advanced options").show(ui, |ui| {
        ui.label(tr("What most people never need to change."));
    });
});
```
