# Glass toast

Toasts of liquid glass: news that arrives on the stage (use_glass_toasts), stacked, opened into a list and cleared.

## Installing

```bash
npx create-bodyshell add glass-toast                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-toast.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/toast.js`
- `src/components/glass/toast.rs`
- the components it uses: [glass-stage](glass-stage.md)
- `mod toast;` in `src/components/glass/mod.rs`
- `#[allow(unused_imports)] pub use toast::GlassToasts;` in `src/components/glass/mod.rs`
- `pub use toast::{GlassToast, GlassToaster, use_glass_toasts};` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/toast.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 1116:

```rust
#[component]
fn ToastDemo() -> Element {
    let toasts = use_glass_toasts();
    let mut next = use_signal(|| 0usize);
    rsx! {
        Demo {
            caption: tr("The stage leans in towards where the toast will stand, the toast rises out of it, and a ripple runs out. Swipe one away, or press the pile to open it."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--430 glass-demo__stage--bottom",
                Backdrop {
                    Shape { tone: "warning", style: "top: 20%; left: 8%; width: 112px; height: 112px; border-radius: 50%" }
                    Shape { tone: "danger", style: "right: 6%; bottom: 30%; width: 160px; height: 80px; rotate: -12deg; border-radius: 16px" }
                }
                GlassButton {
                    cover: 0.6,
                    class: "glass-demo__notify",
                    onclick: move |_| {
                        let (title, text, action) = NEWS[next() % NEWS.len()];
                        next += 1;
                        toasts
                            .notify(GlassToast {
                                title: tr(title).to_string(),
                                description: Some(tr(text).to_string()),
                                action: Some(tr(action).to_string()),
                                said: None,
                            });
                    },
                    Icon { name: IconName::Bell, size: 16 }
                    {tr("Notify")}
                }
                GlassToaster {
                    toasts,
                    label: tr("Notifications"),
                    title: tr("Notifications"),
                    show_less: tr("Show less"),
                    clear: tr("Clear all"),
                }
            }
        }
    }
}
```
