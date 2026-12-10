# Glass tabs

A segmented control whose selection travels as a glass lens: a flat highlight under the chosen option at rest, it clears while it travels or is held and frosts back over where it lands.

## Installing

```bash
npx create-bodyshell add glass-tabs                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-tabs.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/tabs.js`
- `src/components/glass/tabs.rs`
- the components it uses: [glass-stage](glass-stage.md)
- `mod tabs;` in `src/components/glass/mod.rs`
- `pub use tabs::{GlassTabs, GlassTabsOption};` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/tabs.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 434:

```rust
#[component]
fn TabsDemo() -> Element {
    let mut range = use_signal(|| "week".to_string());
    let chosen = RANGES.iter().find(|(value, ..)| *value == range()).copied().unwrap_or(RANGES[1]);
    let options: Vec<GlassTabsOption> = RANGES.iter().map(|(value, label, ..)| GlassTabsOption { value: value.to_string(), label: tr(label).to_string() }).collect();
    rsx! {
        Demo {
            caption: tr("The selection travels as a lens: it clears on the way and frosts back over where it lands. Drag it across, or use the arrow keys."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {
                    Shape { tone: "muted", style: "top: 24px; left: 10%; width: 112px; height: 64px; border-radius: 9999px" }
                    Shape { tone: "accent", style: "right: 12%; bottom: 32px; width: 80px; height: 80px; rotate: 12deg; border-radius: 16px" }
                }
                div { class: "glass-demo__column",
                    div { class: "glass-demo__figure", "data-glass-skip": "",
                        p { class: "glass-demo__figure-line",
                            GlassSwap { class: "glass-demo__number", text: tr(chosen.2) }
                            span { class: "glass-demo__unit", {tr("km")} }
                        }
                        p { class: "glass-demo__distance", {tr(chosen.3)} }
                    }
                    GlassTabs { label: tr("Range"), options, value: range(), onchange: move |value| range.set(value) }
                }
            }
        }
    }
}
```
