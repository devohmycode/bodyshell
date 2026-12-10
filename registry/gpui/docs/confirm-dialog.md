# Confirm dialog

A dialog that asks before an action: the safe answer first, the one that cannot be undone in the danger colour. Escape answers cancel.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/confirm-dialog.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/confirm_dialog.rs`
- the components it uses: [button](button.md), [dialog](dialog.md)
- `mod confirm_dialog;` in `src/controls.rs`
- `pub use confirm_dialog::confirm_dialog;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 246:

```rust
page.push(controls::card(
    p,
    L::RotateCcw,
    tr("Confirm dialog"),
    Some(tr("Asks before an action that cannot be undone")),
    controls::button_of("demo-dialog", p, ButtonKind::Danger, Some(L::RotateCcw), tr("Reset the demo"), act(cx, |this, _| this.dialog_open = true)),
));
```

From `src/pages/components.rs`, line 438:

```rust
if shell.dialog_open {
    let cancel = act(cx, |this, _| this.dialog_open = false);
    let reset = act(cx, |this, _| {
        this.dialog_open = false;
        this.demo = Demo::default();
    });
    return Some(controls::confirm_dialog(
        p,
        tr("Reset the demo?"),
        tr("The controls of this page go back to their starting state. Your appearance settings do not change."),
        tr("Cancel"),
        tr("Reset"),
        cancel,
        reset,
        cx,
    ));
}
```
