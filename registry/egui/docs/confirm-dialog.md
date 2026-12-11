# Confirm dialog

A dialog that asks before an action: widgets::confirm. The focus starts on Cancel, the action is in the danger colour, and Escape cancels.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/confirm-dialog.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/confirm_dialog.rs`
- the components it uses: [button](button.md), [dialog](dialog.md)
- 1 text in `locales/fr.toml`
- `mod confirm_dialog;` in `src/widgets.rs`
- `pub use confirm_dialog::confirm;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 371:

```rust
widgets::setting(
    ui,
    look,
    tr("Confirmation"),
    tr("A question asked over the window, with its two answers"),
    |ui| {
        if ui.button(tr("Reset the demo")).clicked() {
            state.resetting = true;
        }
    },
);
let confirmed = widgets::confirm(
    ui,
    look,
    "reset the demo",
    &mut state.resetting,
    tr("Reset the demo?"),
    tr("The controls of this page go back to their starting state. Your appearance settings do not change."),
    tr("Reset"),
);
if confirmed {
    *state = State::default();
}
```
