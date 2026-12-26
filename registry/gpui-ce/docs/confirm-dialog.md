# Confirm dialog

A dialog that asks before an action: the focus on the safe answer, the other in the danger colour when it cannot be undone, Escape cancels (`confirm_dialog`).

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/confirm-dialog.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/confirm_dialog.rs`
- the components it uses: [button](button.md), [dialog](dialog.md)
- `mod confirm_dialog;` in `src/controls.rs`
- `pub use confirm_dialog::confirm_dialog;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 533:

```rust
controls::confirm_dialog(
    p,
    tr("Reset the demo?"),
    tr("The controls of this page go back to how they started. Your appearance settings do not change."),
    tr("Cancel"),
    tr("Reset"),
    ButtonKind::Danger,
    close,
    confirm,
    cx,
)
```
