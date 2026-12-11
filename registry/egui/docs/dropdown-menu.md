# Dropdown menu

A menu opened from a button: egui's menu_button through widgets::dropdown_menu, with items and their shortcuts, separators, a checked item and a disabled one; the arrows move, Enter chooses, Escape closes it and gives the focus back to the button.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/dropdown-menu.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/dropdown_menu.rs`
- `mod dropdown_menu;` in `src/widgets.rs`
- `pub use dropdown_menu::dropdown_menu;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 398:

```rust
widgets::setting(ui, look, tr("Dropdown menu"), tr("Actions in a menu opened from a button"), |ui| {
    widgets::dropdown_menu(ui, tr("Actions"), |ui| {
        let duplicate = egui::Button::new(tr("Duplicate")).shortcut_text(ui.ctx().format_shortcut(&DUPLICATE));
        if ui.add(duplicate).clicked() {
            state.chosen(tr_key("Duplicate"));
        }
        if ui.add(egui::Button::new(tr("Rename")).shortcut_text(ui.ctx().format_shortcut(&RENAME))).clicked() {
            state.chosen(tr_key("Rename"));
        }
        ui.separator();
        ui.checkbox(&mut state.pinned, tr("Pinned"));
        ui.add_enabled(false, egui::Button::new(tr("Move to another project")));
        ui.separator();
        if ui.button(RichText::new(tr("Remove")).color(look.p.danger)).clicked() {
            state.chosen(tr_key("Remove"));
        }
    });
});
```
