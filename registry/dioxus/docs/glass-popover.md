# Glass popover

A popover of liquid glass: its button lets go of its label and its glass grows up into the popover, then folds back.

## Installing

```bash
npx create-bodyshell add glass-popover                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-popover.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/morph.js`
- `src/components/glass/popover.rs`
- the components it uses: [glass-stage](glass-stage.md), [glass-swap](glass-swap.md)
- `mod popover;` in `src/components/glass/mod.rs`
- `pub use popover::GlassPopover;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/morph.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 867:

```rust
#[component]
fn PopoverDemo() -> Element {
    let mut when = use_signal(|| None::<usize>);
    let label = when().and_then(|i| WHEN.get(i)).map_or(tr("Remind me"), |(_, text)| tr(text));
    rsx! {
        Demo {
            caption: tr("The button lets go of its label and its glass grows up into the popover, then folds back; the time you pick becomes its label."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--330",
                Backdrop {
                    Shape { tone: "danger", style: "top: 32px; left: 10%; width: 96px; height: 96px; rotate: 12deg; border-radius: 24px" }
                    Shape { tone: "accent", style: "right: 10%; bottom: 40px; width: 64px; height: 64px; border-radius: 50%" }
                }
                GlassPopover {
                    trigger: rsx! {
                        Icon { name: IconName::AlarmClock, size: 16 }
                        GlassSwap { text: label }
                    },
                    title: tr("Remind me"),
                    description: tr("We will send one notification, then leave you alone."),
                    div { class: "glass-demo__times",
                        for (i , (icon , text)) in WHEN.iter().enumerate() {
                            button {
                                key: "{i}",
                                r#type: "button",
                                class: "glass-demo__time",
                                "data-glass-close": "",
                                onclick: move |_| when.set(Some(i)),
                                Icon { name: *icon, size: 16 }
                                {tr(text)}
                            }
                        }
                    }
                }
            }
        }
    }
}
```
