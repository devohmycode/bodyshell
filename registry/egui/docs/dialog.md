# Dialog

A window over the app with a title, content and actions: widgets::dialog on egui's Modal. Tab stays inside while it is open, Escape and a click beside it close it, and the focus goes back to what opened it.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/dialog.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/dialog.rs`
- `mod dialog;` in `src/widgets.rs`
- `pub use dialog::{dialog, dialog_buttons};` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 347:

```rust
widgets::setting(ui, look, tr("Dialog"), &tr_with("Project: {name}", &[("name", &state.project)]), |ui| {
    if ui.button(tr("Rename")).clicked() {
        state.draft = state.project.clone();
        state.renaming = true;
    }
});
widgets::dialog(ui, "rename the project", &mut state.renaming, tr("Rename the project"), |ui, just_opened| {
    let name = widgets::field(ui, look, tr("Project name"), None, None, |ui| {
        ui.add(egui::TextEdit::singleline(&mut state.draft))
    });
    if just_opened {
        name.request_focus();
    }
    widgets::dialog_buttons(ui, |ui| {
        let save = widgets::accent_button(ui, look, tr("Save"));
        let cancel = ui.button(tr("Cancel"));
        if save.clicked() && !state.draft.trim().is_empty() {
            state.project = state.draft.trim().to_string();
        }
        save.clicked() || cancel.clicked()
    })
});
```
