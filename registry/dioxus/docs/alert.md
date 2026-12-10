# Alert

A banner inside the page, distinct from the toasts, in info, success, warning and error looks, each with its icon: a title, a text and an optional action; errors and warnings are announced at once (role alert).

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/alert.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/alert.css`
- `src/components/alert.rs`
- `mod alert;` in `src/components/mod.rs`
- `pub use alert::{Alert, AlertKind};` in `src/components/mod.rs`
- `include_str!("alert.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 622:

```rust
#[component]
fn Alerts() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::TriangleAlert,
            title: tr("Alert"),
            description: tr("A message inside the page, which stays until the page drops it"),
            below: rsx! {
                Alert { kind: AlertKind::Info, title: tr("A new version is out"), text: tr("It brings the drop-down menu and the table."),
                    Button { label: tr("View"), onclick: move |_| {} }
                }
                Alert { kind: AlertKind::Success, title: tr("Saved"), text: tr("Every change is kept.") }
                Alert { kind: AlertKind::Warning, title: tr("Low disk space"), text: tr("Less than 1 GB is left on this drive.") }
                Alert { kind: AlertKind::Error, title: tr("The synchronisation failed"), text: tr("The server cannot be reached."),
                    Button { label: tr("Try again"), onclick: move |_| notify(ToastKind::Info, tr("Trying again")) }
                }
            },
        }
    }
}
```
