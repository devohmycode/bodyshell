# Empty state

What a page shows when it has nothing yet: widgets::empty_state, with an icon, a title, a text and an optional action.

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (egui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/egui/empty-state.json   # in any eframe =0.38.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/widgets/empty_state.rs`
- the components it uses: [button](button.md)
- `mod empty_state;` in `src/widgets.rs`
- `pub use empty_state::empty_state;` in `src/widgets.rs`

## Example

From `src/pages/gallery.rs`, line 511:

```rust
widgets::card(ui, look, |ui| {
    let title = tr("No messages yet");
    let write = widgets::empty_state(
        ui,
        look,
        Icon::Inbox,
        title,
        tr("The messages you get will show here."),
        Some(tr("Write a message")),
    );
    if write.is_some_and(|button| button.clicked()) {
        state.toasts.push(Tone::Information, tr("A new message is open."), None);
    }
});
```
