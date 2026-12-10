# Dialog

A modal window over the app with a title, content and two actions: it takes the focus, keeps Tab inside, closes with Escape or a click on the veil, and gives the focus back to what opened it.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/dialog.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/dialog.css`
- `src/components/dialog.rs`
- the components it uses: [button](button.md)
- `mod dialog;` in `src/components/mod.rs`
- `pub use dialog::Dialog;` in `src/components/mod.rs`
- `include_str!("dialog.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 407:

```rust
#[component]
fn DialogDemo() -> Element {
    let mut open = use_signal(|| false);
    let mut name = use_signal(|| "notes.md".to_string());
    rsx! {
        SettingCard {
            icon: IconName::FileText,
            title: tr("Dialog"),
            description: tr("A window over the app: Tab stays inside, Escape closes it and gives the focus back"),
            Button { label: tr("Rename…"), onclick: move |_| open.set(true) }
        }
        Dialog {
            open: open(),
            title: tr("Rename the file"),
            confirm: tr("Rename"),
            cancel: tr("Cancel"),
            onconfirm: move |_| {
                open.set(false);
                notify(ToastKind::Success, tr_with("Renamed to {name}", &[("name", &name())]));
            },
            oncancel: move |_| open.set(false),
            TextField { label: tr("Name"), value: name(), oninput: move |text| name.set(text) }
        }
    }
}
```
