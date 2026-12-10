# Separator

A line between groups, horizontal or vertical (role separator with its orientation).

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/separator.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/separator.css`
- `src/components/separator.rs`
- `mod separator;` in `src/components/mod.rs`
- `pub use separator::Separator;` in `src/components/mod.rs`
- `include_str!("separator.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 702:

```rust
#[component]
fn SeparatorDemo() -> Element {
    rsx! {
        SettingCard {
            icon: IconName::Minus,
            title: tr("Separator"),
            description: tr("Across between groups, upright between the items of a row"),
            below: rsx! {
                div { class: "gallery-row",
                    Button { label: tr("Cut"), kind: ButtonKind::Subtle, onclick: move |_| {} }
                    Button { label: tr("Copy"), kind: ButtonKind::Subtle, onclick: move |_| {} }
                    Separator { vertical: true }
                    Button { label: tr("Paste"), kind: ButtonKind::Subtle, onclick: move |_| {} }
                }
                Separator {}
                p { class: "gallery-output", {tr("Below the line, another group.")} }
            },
        }
    }
}
```
