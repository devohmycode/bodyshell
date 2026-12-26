# Toast

A notification on glass at the foot of the window, in a tone, with an optional action: it goes away after the time chosen or stays while hovered, an error stays until it is closed, a long one opens whole on a click and is copied; it stands above a bar at the foot of the page that says where it is; it never takes the focus and is read out (`toast`, `toast_layer`, `toasts_above`).

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/toast.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/toast.rs`
- the components it uses: [button](button.md)
- 5 texts in `locales/fr.toml`
- `mod toast;` in `src/controls.rs`
- `pub use toast::{in_the_corner, toast, toast_layer, toasts_above, toasts_reach};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 347:

```rust
let undo: MenuRun = Rc::new(act(cx, |this, _| this.demo.last_action = tr("Undone").into()));
let toasts = controls::panel(p).child(
    h_flex()
        .flex_wrap()
        .gap_2()
        .child(toast_button("demo-toast-info", p, Tone::Info, tr_key("Information"), tr_key("A new version is ready"), None))
        .child(toast_button("demo-toast-success", p, Tone::Success, tr_key("Success"), tr_key("The file was saved"), Some(undo)))
        .child(toast_button("demo-toast-warning", p, Tone::Warning, tr_key("Warning"), tr_key("The disk is almost full"), None))
        .child(toast_button("demo-toast-error", p, Tone::Danger, tr_key("Error"), tr_key("The upload failed"), None)),
);
```
