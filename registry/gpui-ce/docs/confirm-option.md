# Confirm dialog with an option

A confirm dialog with a check box under its text, for what goes with the action, and a line that says what it means; the focus is still on the safe answer first (`confirm_option`, `DialogOption`).

## Installing

```bash
npx create-bodyshell add confirm-option                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/confirm-option.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/confirm_option.rs`
- the components it uses: [button](button.md), [checkbox](checkbox.md), [confirm-dialog](confirm-dialog.md)
- `mod confirm_option;` in `src/controls.rs`
- `pub use confirm_option::{DialogOption, confirm_option};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 555:

```rust
let copies = DialogOption::new(tr("Delete its copies too"), with_copies, act(cx, |this, _| this.demo.with_copies = !this.demo.with_copies))
    .note(tr("Three copies are in the backup folder. Left unticked, they stay there."));
controls::confirm_option(
    p,
    tr("Delete the holiday photo?"),
    tr("A photo that is deleted cannot be brought back."),
    copies,
    tr("Cancel"),
    tr("Delete"),
    ButtonKind::Danger,
    close,
    delete,
    cx,
)
```
