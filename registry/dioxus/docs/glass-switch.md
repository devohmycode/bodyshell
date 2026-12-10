# Glass switch

A switch whose knob is liquid glass: a pill at rest that swells into a clear lens while it crosses the track, then frosts back over where it lands; Space, a drag or a click on its label turns it.

## Installing

```bash
npx create-bodyshell add glass-switch                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-switch.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/switch.js`
- `src/components/glass/switch.rs`
- the components it uses: [glass-stage](glass-stage.md)
- `mod switch;` in `src/components/glass/mod.rs`
- `pub use switch::GlassSwitch;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/switch.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 464:

```rust
#[component]
fn SwitchDemo() -> Element {
    let mut notifications = use_signal(|| true);
    let mut wifi = use_signal(|| false);
    let mut low_power = use_signal(|| true);
    rsx! {
        Demo { caption: tr("The knob swells into a clear lens while it crosses the track. Tap it, drag it, or flick it."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--column",
                Backdrop {
                    Shape { tone: "warning", style: "bottom: 24px; left: 12%; width: 64px; height: 64px; border-radius: 50%" }
                }
                GlassSwitch {
                    class: "glass-demo__toggle",
                    label: tr("Notifications"),
                    description: tr("Banners and sounds"),
                    checked: notifications(),
                    onchange: move |on| notifications.set(on),
                }
                GlassSwitch {
                    class: "glass-demo__toggle",
                    label: tr("Wi-Fi"),
                    color: "hsl(var(--warning))",
                    checked: wifi(),
                    onchange: move |on| wifi.set(on),
                }
                GlassSwitch {
                    class: "glass-demo__toggle",
                    label: tr("Low power"),
                    color: "hsl(var(--danger))",
                    checked: low_power(),
                    onchange: move |on| low_power.set(on),
                }
            }
        }
    }
}
```
