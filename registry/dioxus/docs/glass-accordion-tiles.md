# Glass accordion tiles

An accordion of liquid glass tiles: a block of tiles that part to open one.

## Installing

```bash
npx create-bodyshell add glass-accordion-tiles                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-accordion-tiles.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/tiles.js`
- `src/components/glass/tiles.rs`
- the components it uses: [glass-stage](glass-stage.md)
- `mod tiles;` in `src/components/glass/mod.rs`
- `pub use tiles::{GlassAccordionTile, GlassAccordionTiles};` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/tiles.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 1074:

```rust
#[component]
fn TilesDemo() -> Element {
    let mut open = use_signal(|| Some("0".to_string()));
    let items: Vec<GlassAccordionTile> = QUESTIONS
        .iter()
        .enumerate()
        .map(|(i, (question, answer))| {
            let answer = tr(answer);
            GlassAccordionTile {
                value: i.to_string(),
                title: tr(question).to_string(),
                content: rsx! {
                    p { "{answer}" }
                },
            }
        })
        .collect();
    rsx! {
        Demo {
            caption: tr("One spring per tile drives its height, the space around it and its corners: an open tile stands clear, rounded all round."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--330",
                Backdrop {
                    Shape { tone: "danger", style: "top: 24px; left: 8%; width: 96px; height: 96px; border-radius: 50%" }
                    Shape { tone: "muted", style: "right: 6%; bottom: 40px; width: 144px; height: 80px; rotate: 12deg; border-radius: 16px" }
                }
                GlassAccordionTiles { items, value: open(), onchange: move |value| open.set(value) }
            }
        }
    }
}
```
