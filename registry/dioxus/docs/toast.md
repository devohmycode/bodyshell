# Toast

Notifications at the bottom right in info, success, warning and error looks, with an optional action (notify_with_action): each goes away after five seconds, stays while the pointer rests on it, never takes the focus and is announced (role status).

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/toast.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/toast.css`
- `src/components/toast.rs`
- the components it uses: [button](button.md)
- 1 text in `locales/fr.toml`
- `mod toast;` in `src/components/mod.rs`
- `pub use toast::{ToastHost, ToastKind, notify, notify_with_action};` in `src/components/mod.rs`
- `include_str!("toast.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 595:

```rust
#[component]
fn Notifications() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::Bell,
            title: tr("Notifications"),
            description: tr("They stay a few seconds, and while the pointer rests on them; their button dismisses them sooner"),
            below: rsx! {
                div { class: "gallery-row",
                    Button { label: tr("Information"), icon: IconName::Info, onclick: move |_| notify(ToastKind::Info, tr("A piece of information")) }
                    Button { label: tr("Success"), icon: IconName::CircleCheck, onclick: move |_| notify(ToastKind::Success, tr("It worked")) }
                    Button { label: tr("Warning"), icon: IconName::TriangleAlert, onclick: move |_| notify(ToastKind::Warning, tr("Something needs a look")) }
                    Button { label: tr("Error"), icon: IconName::CircleX, onclick: move |_| notify(ToastKind::Error, tr("Something went wrong")) }
                    Button {
                        label: tr("With an action"),
                        onclick: move |_| {
                            notify_with_action(ToastKind::Info, tr("The file is in the bin"), tr("Undo"), || notify(ToastKind::Success, tr("The file is back")))
                        },
                    }
                }
            },
        }
    }
}
```
