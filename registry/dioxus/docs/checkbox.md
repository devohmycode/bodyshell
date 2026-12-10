# Checkbox

A native checkbox drawn in the theme: on, off or mixed (a box that stands for others, some ticked); Space or a click on its label toggles it; disabled.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/checkbox.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/checkbox.css`
- `src/components/checkbox.rs`
- `mod checkbox;` in `src/components/mod.rs`
- `pub use checkbox::Checkbox;` in `src/components/mod.rs`
- `include_str!("checkbox.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 173:

```rust
#[component]
fn Checkboxes() -> Element {
    let mut news = use_signal(|| true);
    let mut tips = use_signal(|| false);
    let all = news() && tips();
    let some = news() != tips();
    rsx! {
        SettingCard {
            icon: IconName::Check,
            title: tr("Checkboxes"),
            description: tr("Space ticks the one that has the focus; the first one stands for the two below it"),
            below: rsx! {
                div { class: "gallery-column",
                    Checkbox {
                        label: tr("All the messages"),
                        checked: all,
                        mixed: some,
                        onchange: move |v| {
                            news.set(v);
                            tips.set(v);
                        },
                    }
                    div { class: "gallery-column gallery-indent",
                        Checkbox { label: tr("Send me the news"), checked: news(), onchange: move |v| news.set(v) }
                        Checkbox { label: tr("Show the tips"), checked: tips(), onchange: move |v| tips.set(v) }
                    }
                    Checkbox { label: tr("Unavailable"), checked: true, disabled: true, onchange: move |_| {} }
                }
            },
        }
    }
}
```
