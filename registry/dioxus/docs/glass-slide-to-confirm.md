# Glass slide to confirm

Slide to confirm: a glass thumb dragged to the end of its track runs an action, then the track draws in to the thumb while it runs and the thumb takes the accent colour once it is done.

## Installing

```bash
npx create-bodyshell add glass-slide-to-confirm                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-slide-to-confirm.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/slide.js`
- `src/components/glass/slide_to_confirm.rs`
- the components it uses: [glass-stage](glass-stage.md), [glass-swap](glass-swap.md)
- `mod slide_to_confirm;` in `src/components/glass/mod.rs`
- `pub use slide_to_confirm::GlassSlideToConfirm;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/slide.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 408:

```rust
#[component]
fn SlideDemo() -> Element {
    rsx! {
        Demo {
            caption: tr("Drag the thumb to the end, flick it past half way, or focus it and hold Space. Let go early and it springs back. The action is simulated."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {
                    Shape { tone: "accent", style: "top: 9%; right: 9%; width: 56px; height: 56px; border-radius: 50%" }
                }
                GlassSlideToConfirm { label: tr("Slide to send"), pending: tr("Sending"), success: tr("Sent"), onconfirm: simulate }
            }
        }
    }
}
```
