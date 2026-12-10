# Select

A drop-down list (ARIA select-only combobox) under its label: Enter, Space, Alt+Down or the arrows open it; the arrows, Home, End, Page Up, Page Down and the first letters move in it; Enter or Space chooses; Escape closes it without changing the value; a click outside closes it.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/select.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/select.css`
- `src/components/select.rs`
- `mod select;` in `src/components/mod.rs`
- `pub use select::Select;` in `src/components/mod.rs`
- `include_str!("select.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 244:

```rust
#[component]
fn SelectDemo() -> Element {
    let mut country = use_signal(|| "fr".to_string());
    let countries: Vec<(String, String)> = [
        ("de", tr("Germany")),
        ("be", tr("Belgium")),
        ("ca", tr("Canada")),
        ("es", tr("Spain")),
        ("fr", tr("France")),
        ("it", tr("Italy")),
        ("jp", tr("Japan")),
        ("ch", tr("Switzerland")),
    ]
    .iter()
    .map(|(code, name)| (code.to_string(), name.to_string()))
    .collect();
    let chosen = countries.iter().find(|(code, _)| *code == country()).map(|(_, name)| name.clone()).unwrap_or_default();
    rsx! {
        SettingCard {
            icon: IconName::Languages,
            title: tr("Select"),
            description: tr("Enter, Space or Alt+Down opens it; the first letters find an item; Escape closes it unchanged"),
            below: rsx! {
                div { class: "gallery-grid",
                    Select {
                        label: tr("Country"),
                        options: countries.clone(),
                        selected: country(),
                        hint: tr_with("Chosen: {item}", &[("item", &chosen)]),
                        onchange: move |v| country.set(v),
                    }
                    Select {
                        label: tr("Unavailable"),
                        options: countries,
                        selected: "fr",
                        disabled: true,
                        onchange: move |_| {},
                    }
                }
            },
        }
    }
}
```
