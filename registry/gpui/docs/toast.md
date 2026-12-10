# Toast

A notification at the bottom right that goes after five seconds, or stays while the pointer is on it: info, success, warning and error looks, an optional action, a close button. It never takes the focus; a live region reads it.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/toast.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/toast.rs`
- 1 text in `locales/fr.toml`
- `mod toast;` in `src/controls.rs`
- `pub use toast::{Toast, toast, toast_layer};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 317:

```rust
let retry = |_: &mut Window, cx: &mut App| {
    controls::toast(Toast::new(Severity::Error, tr("The file could not be sent.")).title(tr("Sending failed")).action(tr("Retry"), say(Severity::Info, tr_key("Sending again…"))), cx)
};
page.push(
    controls::panel(p)
        .child(
            h_flex()
                .flex_wrap()
                .gap_2()
                .child(controls::button("demo-toast-info", p, tr("Information"), say(Severity::Info, tr_key("A new version is ready to install."))))
                .child(controls::button("demo-toast-success", p, tr("Success"), say(Severity::Success, tr_key("Your changes are saved."))))
                .child(controls::button("demo-toast-warning", p, tr("Warning"), say(Severity::Warning, tr_key("The disk is almost full."))))
                .child(controls::button("demo-toast-error", p, tr("Error, with an action"), retry)),
        )
        .child(div().text_xs().text_color(p.text_secondary).child(tr("A toast goes away after five seconds, or stays while the pointer is on it.")))
        .into_any_element(),
);
```
