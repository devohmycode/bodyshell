# Dialog

A window over the app with a title, a text and its actions, over a scrim that takes every press. It takes the focus on its first button, Tab and Shift+Tab go round its buttons without leaving it (gpui-base's focus trap), Escape or a press outside closes it, and the focus goes back to what opened it.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/dialog.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/dialog.rs`
- the components it uses: [button](button.md)
- `mod dialog;` in `src/controls.rs`
- `pub use dialog::dialog;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 236:

```rust
page.push(controls::card(
    p,
    L::AppWindow,
    tr("Dialog"),
    Some(tr("A window over the app, with a title, a text and its actions")),
    controls::button("demo-info", p, tr("Show a dialog"), act(cx, |this, _| this.info_open = true)),
));
```

From `src/pages/components.rs`, line 457:

```rust
if shell.info_open {
    let close = act(cx, |this, _| this.info_open = false);
    return Some(controls::dialog(
        p,
        tr("About this page"),
        tr("Each control here is a function of src/controls/, drawn on the palette. Escape or a press outside closes this window."),
        vec![controls::button_of("dialog-close", p, ButtonKind::Accent, None, tr("Close"), close)],
        act(cx, |this, _| this.info_open = false),
        cx,
    ));
}
```
