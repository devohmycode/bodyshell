# Glass accordion

An accordion of liquid glass: glass pills that each grow into a card, width and height together, while the others make room.

## Installing

```bash
npx create-bodyshell add glass-accordion                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-accordion.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/accordion.rs`
- `src/components/glass/js/accordion.js`
- the components it uses: [glass-stage](glass-stage.md)
- `mod accordion;` in `src/components/glass/mod.rs`
- `pub use accordion::{GlassAccordion, GlassAccordionItem};` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/accordion.js"), "}\n",` in `src/components/glass/mod.rs`
- `ChevronUp,` in `src/components/icons.rs`
- `IconName::ChevronUp => rsx! { path { d: "m18 15-6-6-6 6" } },` in `src/components/icons.rs`

## Example

From `src/pages/glass.rs`, line 1020:

```rust
#[component]
fn AccordionDemo() -> Element {
    let mut open = use_signal(|| None::<String>);
    let items: Vec<GlassAccordionItem> = STEPS
        .iter()
        .enumerate()
        .map(|(i, (title, text))| {
            let (title, text) = (tr(title), tr(text));
            GlassAccordionItem {
                value: i.to_string(),
                label: title.to_string(),
                icon: Some(IconName::CirclePlus),
                content: rsx! {
                    p {
                        b { "{title}." }
                        " {text}"
                    }
                },
            }
        })
        .collect();
    rsx! {
        Demo {
            caption: tr("Glass pills that each grow into a card, width and height together, while the others make room; up and down step from card to card."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--370",
                Backdrop {
                    Shape { tone: "fg", style: "top: 32px; right: 20%; width: 96px; height: 96px; border-radius: 50%" }
                    Shape { tone: "success", style: "bottom: 24px; left: 30%; width: 176px; height: 64px; border-radius: 9999px" }
                }
                GlassAccordion {
                    items,
                    label: tr("Getting started"),
                    previous_label: tr("Previous step"),
                    next_label: tr("Next step"),
                    close_label: tr("Close"),
                    value: open(),
                    onchange: move |value| open.set(value),
                }
            }
        }
    }
}
```
