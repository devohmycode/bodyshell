# Dialog

A glass card over the dimmed window: the focus stays among its buttons, Escape closes it, the focus goes back where it was (`dialog`, `dialog_with`, `dialog_button`).

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/dialog.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/dialog.rs`
- the components it uses: [button](button.md)
- `mod dialog;` in `src/controls.rs`
- `pub use dialog::{dialog, dialog_button, dialog_with};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 425:

```rust
let ok = controls::dialog_button("notice-ok", p, ButtonKind::Primary, tr("Got it"), act(cx, |this, _| this.demo.notice_open = false), cx);
controls::dialog(
    p,
    tr("What a dialog does"),
    tr("It keeps the focus inside while it is open, closes with Escape, and gives the focus back to the button that opened it."),
    vec![ok],
    act(cx, |this, _| this.demo.notice_open = false),
)
```
