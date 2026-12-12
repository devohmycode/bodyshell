# Confirmation dialog

A confirmation dialog in the middle of the screen (Dialog), with a title, a message and two buttons: ← → or Tab choose a button, Enter presses it, Esc cancels; a dialog that deletes something starts on Cancel.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/dialog.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/dialog.rs`
- `pub mod dialog;` in `src/components/mod.rs`

## Example

From `src/pages/components.rs`, line 188:

```rust
fn delete_dialog() -> Dialog {
    Dialog::new(tr("Delete the draft?"), tr("The draft will be gone for good."), tr("Delete"), tr("Cancel"), true)
}
```
