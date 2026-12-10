# Glass action button

A glass button that runs an action: its arrow floats apart as a droplet, melts back in while held or while the action runs, and splits off again once it is done.

## Installing

```bash
npx create-bodyshell add glass-action-button                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-action-button.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/action_button.rs`
- `src/components/glass/js/action.js`
- the components it uses: [glass-stage](glass-stage.md), [glass-swap](glass-swap.md)
- `mod action_button;` in `src/components/glass/mod.rs`
- `pub use action_button::GlassActionButton;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/action.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 352:

```rust
#[component]
fn ActionDemo() -> Element {
    rsx! {
        Demo {
            caption: tr("Its arrow floats apart as a droplet. Hold it and the droplet melts in; press it and the action runs, then the droplet splits off again."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {
                    Shape { tone: "success", style: "top: 10%; right: 8%; width: 96px; height: 96px; border-radius: 50%" }
                    div { class: "glass-demo__stripes" }
                }
                GlassActionButton { idle: tr("Deploy"), pending: tr("Deploying"), success: tr("Deployed"), onaction: simulate }
            }
        }
    }
}
```
