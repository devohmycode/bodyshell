# Toast

A notification that goes away by itself: widgets::Toasts, at the bottom right of the window, in four tones with an optional action. It stays while hovered, never takes the focus, and is announced to assistive technology.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/toast.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/toast.rs`
- the components it uses: [button](button.md)
- `mod toast;` in `src/widgets.rs`
- `pub use toast::Toasts;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 457:

```rust
widgets::setting_wide(ui, look, tr("Toasts"), tr("Notifications that go away by themselves"), |ui| {
    if ui.button(tr("Information")).clicked() {
        state.toasts.push(Tone::Information, tr("The draft is saved."), None);
    }
    if ui.button(tr("Success")).clicked() {
        state.sent = Some(state.toasts.push(Tone::Success, tr("The file is sent."), Some(tr("Undo"))));
    }
    if ui.button(tr("Warning")).clicked() {
        state.toasts.push(Tone::Warning, tr("The disk is almost full."), None);
    }
    if ui.button(tr("Error")).clicked() {
        state.failed =
            Some(state.toasts.push(Tone::Danger, tr("The file could not be sent."), Some(tr("Try again"))));
    }
});
let acted = state.toasts.show(ui.ctx(), look);
if acted.is_some() && acted == state.sent {
    state.toasts.push(Tone::Information, tr("The sending is undone."), None);
} else if acted.is_some() && acted == state.failed {
    state.toasts.push(Tone::Success, tr("The file is sent."), None);
}
```
