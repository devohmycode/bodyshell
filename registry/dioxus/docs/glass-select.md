# Glass select

A select of liquid glass: its list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards.

## Installing

```bash
npx create-bodyshell add glass-select                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-select.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/select.js`
- `src/components/glass/select.rs`
- the components it uses: [glass-stage](glass-stage.md)
- `mod select;` in `src/components/glass/mod.rs`
- `pub use select::{GlassSelect, GlassSelectOption};` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/select.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 796:

```rust
#[component]
fn SelectDemo() -> Element {
    let mut speed = use_signal(|| None::<String>);
    rsx! {
        Demo {
            caption: tr("The list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--330 glass-demo__stage--top",
                Backdrop {
                    Shape { tone: "muted", style: "bottom: 32px; left: 10%; width: 96px; height: 96px; border-radius: 50%" }
                    Shape { tone: "accent", style: "top: 40%; right: 8%; width: 144px; height: 64px; rotate: 12deg; border-radius: 16px" }
                }
                GlassSelect {
                    label: tr("Delivery"),
                    placeholder: tr("Choose a speed"),
                    options: vec![
                        GlassSelectOption::new("standard", tr("Standard")),
                        GlassSelectOption::new("express", tr("Express")),
                        GlassSelectOption::new("same-day", tr("Same day")),
                        GlassSelectOption::new("pickup", tr("Pickup (closed today)")).disabled(),
                    ],
                    value: speed(),
                    onchange: move |value| speed.set(Some(value)),
                }
            }
        }
    }
}
```
