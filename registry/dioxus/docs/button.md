# Button

A <button> in four kinds (standard, accent for the main action, subtle, danger), disabled, with an icon and its text (Button) or an icon alone named for assistive technology (IconButton); Enter and Space press it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/button.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/button.css`
- `src/components/button.rs`
- `mod button;` in `src/components/mod.rs`
- `pub use button::{Button, ButtonKind, IconButton};` in `src/components/mod.rs`
- `include_str!("button.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 61:

```rust
#[component]
fn Buttons() -> Element {
    let mut pressed = use_signal(|| 0u32);
    rsx! {
        SettingCard {
            icon: IconName::Grid,
            title: tr("Buttons"),
            description: tr("Four kinds, with or without an icon, or only an icon"),
            below: rsx! {
                div { class: "gallery-row",
                    Button { label: tr("Standard"), onclick: move |_| pressed += 1 }
                    Button { label: tr("Main action"), kind: ButtonKind::Accent, onclick: move |_| pressed += 1 }
                    Button { label: tr("Subtle"), kind: ButtonKind::Subtle, onclick: move |_| pressed += 1 }
                    Button { label: tr("Delete"), kind: ButtonKind::Danger, icon: IconName::CircleX, onclick: move |_| pressed += 1 }
                    Button { label: tr("Unavailable"), disabled: true, onclick: move |_| pressed += 1 }
                    IconButton { icon: IconName::Bell, label: tr("An icon button"), onclick: move |_| pressed += 1 }
                }
                p { class: "gallery-output", {tr_with("Pressed {count} times", &[("count", &pressed())])} }
            },
        }
    }
}
```
