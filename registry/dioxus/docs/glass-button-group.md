# Glass button group

A toolbar of glass buttons: related actions share one body of glass that swells as a whole under the pointer, and an icon opens into its word while pointed at or focused; the arrows move between the items.

## Installing

```bash
npx create-bodyshell add glass-button-group                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-button-group.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/button_group.rs`
- `src/components/glass/js/group.js`
- the components it uses: [glass-stage](glass-stage.md)
- `mod button_group;` in `src/components/glass/mod.rs`
- `pub use button_group::{GlassButtonGroup, GlassButtonGroupBody, GlassButtonGroupItem, GlassMaterial};` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/group.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 370:

```rust
#[component]
fn GroupDemo() -> Element {
    rsx! {
        Demo {
            caption: tr("One body of glass per group: point at it and the whole body swells; hover an icon and it opens into its word. Arrow keys move between the items."),
            GlassStage { class: "glass-demo__stage",
                Backdrop {
                    div { class: "glass-demo__columns",
                        div { class: "glass-shape--success" }
                        div { class: "glass-shape--bg" }
                        div { class: "glass-shape--accent" }
                        div { class: "glass-shape--fg" }
                        div { class: "glass-shape--danger" }
                        div { class: "glass-shape--muted" }
                    }
                }
                GlassButtonGroup { label: tr("Message"),
                    GlassButtonGroupBody { material: GlassMaterial::Inverse,
                        GlassButtonGroupItem { icon: IconName::ArrowLeft, label: tr("Back"), reveal: true }
                    }
                    GlassButtonGroupBody { material: GlassMaterial::Surface,
                        GlassButtonGroupItem { icon: IconName::Archive, label: tr("Archive"), reveal: true, keep: true }
                        GlassButtonGroupItem { icon: IconName::Flag, label: tr("Report"), reveal: true, keep: true }
                    }
                    GlassButtonGroupBody { material: GlassMaterial::Clear,
                        GlassButtonGroupItem { icon: IconName::Clock, label: tr("Snooze"), reveal: true }
                    }
                    GlassButtonGroupBody {
                        GlassButtonGroupItem { icon: IconName::Ellipsis, label: tr("More") }
                    }
                }
            }
        }
    }
}
```
