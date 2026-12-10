# Radio group

Choice (segments) and Swatches (colours): native radio buttons of one group in a radiogroup, one tab stop, the arrows move the choice.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/radio-group.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/radio_group.css`
- `src/components/radio_group.rs`
- `mod radio_group;` in `src/components/mod.rs`
- `pub use radio_group::{Choice, Swatches};` in `src/components/mod.rs`
- `include_str!("radio_group.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 224:

```rust
#[component]
fn RadioDemo() -> Element {
    let mut size = use_signal(|| "medium".to_string());
    let sizes = vec![
        ("small".to_string(), tr("Small").to_string()),
        ("medium".to_string(), tr("Medium").to_string()),
        ("large".to_string(), tr("Large").to_string()),
    ];
    rsx! {
        SettingCard {
            icon: IconName::Contrast,
            title: tr("Choice"),
            description: tr("Radio buttons: the arrows move the choice"),
            Choice { name: "gallery-size", label: tr("Size"), options: sizes, selected: size(), onchange: move |v| size.set(v) }
        }
    }
}
```
