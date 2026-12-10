# Glass checkbox

A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in; Space toggles it, square or round.

## Installing

```bash
npx create-bodyshell add glass-checkbox                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-checkbox.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/checkbox.rs`
- `src/components/glass/js/checkbox.js`
- the components it uses: [glass-stage](glass-stage.md)
- `mod checkbox;` in `src/components/glass/mod.rs`
- `pub use checkbox::GlassCheckbox;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/checkbox.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 503:

```rust
#[component]
fn CheckboxDemo() -> Element {
    let mut remember = use_signal(|| true);
    let mut circle = use_signal(|| false);
    let mut copy = use_signal(|| true);
    rsx! {
        Demo { caption: tr("Each box sits under a cap of clear glass that swells while pressed; the check draws itself in."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--column",
                Backdrop {
                    Shape { tone: "muted", style: "top: 24px; right: 14%; width: 96px; height: 48px; border-radius: 9999px" }
                }
                GlassCheckbox { class: "glass-demo__toggle", label: tr("Remember this device"), checked: remember(), onchange: move |on| remember.set(on) }
                GlassCheckbox {
                    class: "glass-demo__toggle",
                    label: tr("Circle"),
                    circle: true,
                    checked: circle(),
                    onchange: move |on| circle.set(on),
                }
                GlassCheckbox {
                    class: "glass-demo__toggle",
                    label: tr("Send me a copy"),
                    color: "hsl(var(--success))",
                    checked: copy(),
                    onchange: move |on| copy.set(on),
                }
            }
        }
    }
}
```
