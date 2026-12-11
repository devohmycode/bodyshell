# Alert

A message inside the page: widgets::alert, with information, success, warning and error tones, each with its icon, and a title, a text and an optional action; widgets::note, a short line in a tone.

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/alert.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/alert.rs`
- `mod alert;` in `src/widgets.rs`
- `pub use alert::{alert, note};` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 480:

```rust
widgets::card(ui, look, |ui| {
    let title = tr("A new version is out");
    widgets::alert(ui, look, Tone::Information, title, tr("It searches faster."), None);
    widgets::alert(ui, look, Tone::Success, tr("Saved"), tr("Your changes are kept."), None);
    widgets::alert(ui, look, Tone::Warning, tr("Almost full"), tr("Only 2 GB are left on the disk."), None);
    let retry = widgets::alert(
        ui,
        look,
        Tone::Danger,
        tr("Not sent"),
        tr("The server did not answer."),
        Some(tr("Send again")),
    );
    if retry.is_some_and(|button| button.clicked()) {
        state.toasts.push(Tone::Success, tr("The file is sent."), None);
    }
});
```
