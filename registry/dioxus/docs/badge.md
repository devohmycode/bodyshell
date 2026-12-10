# Badge

A small label or count in neutral, accent, success, warning and danger looks.

## Installing

```bash
npx create-bodyshell add badge                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/badge.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/badge.css`
- `src/components/badge.rs`
- `mod badge;` in `src/components/mod.rs`
- `pub use badge::{Badge, BadgeKind};` in `src/components/mod.rs`
- `include_str!("badge.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 645:

```rust
#[component]
fn Badges() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::CircleCheck,
            title: tr("Badges"),
            description: tr("Neutral, accent, success, warning and danger"),
            below: rsx! {
                div { class: "gallery-row",
                    Badge { label: tr("Draft") }
                    Badge { label: "12", kind: BadgeKind::Accent }
                    Badge { label: tr("Done"), kind: BadgeKind::Success }
                    Badge { label: tr("Pending"), kind: BadgeKind::Warning }
                    Badge { label: tr("Failed"), kind: BadgeKind::Danger }
                }
            },
        }
    }
}
```
