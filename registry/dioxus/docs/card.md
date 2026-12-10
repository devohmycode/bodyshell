# Card

SettingCard (an icon, a title, a description, actions on the right and content under them) and Panel (a free framed group), in the theme's surface colour.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/card.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/card.css`
- `src/components/card.rs`
- `mod card;` in `src/components/mod.rs`
- `pub use card::{Panel, SettingCard};` in `src/components/mod.rs`
- `include_str!("card.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 685:

```rust
#[component]
fn CardDemo() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::Layers,
            title: tr("Card"),
            description: tr("A framed group: a title, content and actions, on the theme's surface"),
            below: rsx! {
                p { style: "margin: 0", {tr("Content goes here: any of the components.")} }
            },
            Button { label: tr("Edit"), onclick: move |_| {} }
        }
    }
}
```
