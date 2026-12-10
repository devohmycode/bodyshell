# Glass slider

A slider whose thumb is liquid glass: a small pill at rest that opens into a wide lens while held and stretches as it moves.

## Installing

```bash
npx create-bodyshell add glass-slider                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-slider.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/slider.js`
- `src/components/glass/slider.rs`
- the components it uses: [glass-stage](glass-stage.md)
- `mod slider;` in `src/components/glass/mod.rs`
- `pub use slider::GlassSlider;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/slider.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 536:

```rust
#[component]
fn SliderDemo() -> Element {
    let mut brightness = use_signal(|| 40.0);
    let mut volume = use_signal(|| 60.0);
    rsx! {
        Demo { caption: tr("A small pill at rest that opens into a wide lens while you hold it. Click the track to jump, or use the arrow keys."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--column",
                Backdrop {
                    Shape { tone: "danger", style: "top: 32px; left: 10%; width: 56px; height: 56px; rotate: 12deg; border-radius: 12px" }
                }
                GlassSlider {
                    label: tr("Brightness"),
                    value: brightness(),
                    start: IconName::Moon,
                    end: IconName::Sun,
                    onchange: move |value| brightness.set(value),
                }
                GlassSlider { label: tr("Volume"), value: volume(), color: "hsl(var(--success))", onchange: move |value| volume.set(value) }
            }
        }
    }
}
```
