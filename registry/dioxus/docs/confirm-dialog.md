# Confirm dialog

The dialog asking before an action: the focus starts on the safe answer (Cancel), Escape cancels, and `danger` puts the destructive answer in the danger colour.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/confirm-dialog.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/confirm_dialog.rs`
- the components it uses: [dialog](dialog.md)
- `mod confirm_dialog;` in `src/components/mod.rs`
- `pub use confirm_dialog::ConfirmDialog;` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 435:

```rust
#[component]
fn ConfirmDemo() -> Element {
    let mut open = use_signal(|| false);
    rsx! {
        SettingCard {
            icon: IconName::TriangleAlert,
            title: tr("Confirm dialog"),
            description: tr("The focus starts on Cancel; Escape cancels; the destructive answer is in red"),
            Button { label: tr("Delete the draft…"), kind: ButtonKind::Danger, onclick: move |_| open.set(true) }
        }
        ConfirmDialog {
            open: open(),
            title: tr("Delete the draft?"),
            message: tr("This cannot be undone."),
            confirm: tr("Delete"),
            cancel: tr("Cancel"),
            danger: true,
            onconfirm: move |_| {
                open.set(false);
                notify(ToastKind::Success, tr("The draft is deleted"));
            },
            oncancel: move |_| open.set(false),
        }
    }
}
```
