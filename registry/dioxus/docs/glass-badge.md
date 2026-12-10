# Glass badge

A small glass badge whose word flows through the lens, looping leftwards with a dot between each pass.

## Installing

```bash
npx create-bodyshell add glass-badge                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-badge.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/badge.rs`
- `src/components/glass/js/badge.js`
- the components it uses: [glass-stage](glass-stage.md)
- `mod badge;` in `src/components/glass/mod.rs`
- `pub use badge::GlassBadge;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/badge.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 641:

```rust
#[component]
fn BadgeDemo() -> Element {
    rsx! {
        Demo { caption: tr("A small glass badge with its word flowing through the lens. Point at its card and the word speeds up."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {}
                div { class: "glass-demo__news",
                    p { class: "glass-demo__month", {tr("December")} }
                    p { class: "glass-demo__headline", {tr("Sliders, switches and checkboxes, now in liquid glass.")} }
                    GlassBadge { text: tr("New"), color: "hsl(var(--danger))", ink: "hsl(var(--bg))", class: "glass-demo__badge--news" }
                }
                div { class: "glass-demo__tiles",
                    div { class: "glass-demo__tile glass-shape--danger",
                        GlassBadge {
                            text: tr("Beta"),
                            color: "hsl(var(--fg))",
                            ink: "hsl(var(--bg))",
                            dot: "hsl(var(--danger))",
                            class: "glass-demo__badge",
                        }
                    }
                    div { class: "glass-demo__tile glass-shape--muted",
                        GlassBadge {
                            text: tr("Live"),
                            color: "hsl(var(--bg))",
                            ink: "hsl(var(--fg))",
                            dot: "hsl(var(--muted))",
                            class: "glass-demo__badge",
                        }
                    }
                    div { class: "glass-demo__tile glass-shape--accent",
                        GlassBadge { text: tr("Pro"), class: "glass-demo__badge" }
                    }
                }
            }
        }
    }
}
```
