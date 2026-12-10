# Glass card

A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre.

## Installing

```bash
npx create-bodyshell add glass-card                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-card.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/card.rs`
- `src/components/glass/js/card.js`
- the components it uses: [glass-stage](glass-stage.md)
- `mod card;` in `src/components/glass/mod.rs`
- `pub use card::GlassCard;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/card.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 592:

```rust
#[component]
fn CardDemo() -> Element {
    let (weekday, day) = today();
    let agenda = [(tr("Design review"), tr("10:00 · Studio"), "accent"), (tr("Launch prep"), tr("14:30 · Online"), "success")];
    let capsules = ["accent", "success", "warning", "muted", "danger", "warning"];
    rsx! {
        Demo {
            caption: tr("Frosted glass you put content on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. Hold it and it lights where you press."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--300 glass-demo__stage--cards",
                Backdrop {
                    for row in 0..2usize {
                        div { key: "{row}", class: if row == 0 { "glass-demo__capsules glass-demo__capsules--top" } else { "glass-demo__capsules glass-demo__capsules--bottom" },
                            for index in 0..16usize {
                                div { key: "{index}", class: "glass-demo__capsule glass-shape--{capsules[(index + row * 3) % capsules.len()]}" }
                            }
                        }
                    }
                    div { class: "glass-demo__fade glass-demo__fade--left" }
                    div { class: "glass-demo__fade glass-demo__fade--right" }
                }
                GlassCard { class: "glass-demo__weather", role: "group", label: tr("Weather in Istanbul"),
                    p { class: "glass-demo__city", {tr("Istanbul")} }
                    p { class: "glass-demo__temperature", {tr("16°")} }
                    p { class: "glass-demo__sky",
                        Icon { name: IconName::Cloud, size: 16 }
                        {tr("Cloudy")}
                    }
                    p { class: "glass-demo__range", {tr("H:19° L:15°")} }
                }
                GlassCard { class: "glass-demo__today", role: "group", label: tr("Today"),
                    p { class: "glass-demo__weekday", {tr(WEEKDAYS[weekday])} }
                    p { class: "glass-demo__day", "{day}" }
                    for (title , when , tone) in agenda {
                        div { key: "{title}", class: "glass-demo__event",
                            i { class: "glass-demo__event-bar glass-shape--{tone}" }
                            span {
                                b { "{title}" }
                                small { "{when}" }
                            }
                        }
                    }
                }
            }
        }
    }
}
```
