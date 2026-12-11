# Check box

A yes or no applied later: egui's Checkbox, on, off and mixed (indeterminate, for a box over others); its label toggles it too, and Space. egui's own widget in the base's theme: it brings no file.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/checkbox.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings


## Example

From `src/pages/gallery.rs`, line 247:

```rust
widgets::setting(ui, look, tr("Check box"), tr("A choice that is ticked and unticked"), |ui| {
    ui.checkbox(&mut state.remind, tr("Remind me"));
});
widgets::card(ui, look, |ui| {
    // a check box over others: ticked when they all are, mixed when only some are
    let (all, some) = (state.email && state.phone, state.email || state.phone);
    let mut every = all;
    let parent = egui::Checkbox::new(&mut every, tr("Every channel")).indeterminate(some && !all);
    if ui.add(parent).changed() {
        (state.email, state.phone) = (every, every);
    }
    ui.indent("channels", |ui| {
        ui.checkbox(&mut state.email, tr("Email"));
        ui.checkbox(&mut state.phone, tr("Text message"));
    });
});
```
