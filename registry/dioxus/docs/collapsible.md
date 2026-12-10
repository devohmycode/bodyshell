# Collapsible

A header button that shows or hides the region under it: a click, Enter or Space opens or closes it, and aria-expanded tells whether it is open.

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/collapsible.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/collapsible.css`
- `src/components/collapsible.rs`
- `mod collapsible;` in `src/components/mod.rs`
- `pub use collapsible::Collapsible;` in `src/components/mod.rs`
- `include_str!("collapsible.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 725:

```rust
#[component]
fn CollapsibleDemo() -> Element {
    let mut advanced = use_signal(|| false);
    let mut details = use_signal(|| true);
    rsx! {
        SettingCard {
            icon: IconName::PanelLeft,
            title: tr("Collapsible"),
            description: tr("A click, Enter or Space opens or closes it"),
            below: rsx! {
                Collapsible { title: tr("Advanced settings"), open: advanced(), ontoggle: move |v| advanced.set(v),
                    p { style: "margin: 0", {tr("More settings, shown when asked.")} }
                }
                Collapsible { title: tr("Details"), open: details(), ontoggle: move |v| details.set(v),
                    p { style: "margin: 0", {tr("The details stay folded until opened.")} }
                }
            },
        }
    }
}
```
