# Glass dropdown menu

A dropdown menu of liquid glass: the menu grows over its button from the button's own glass; its items (GlassMenuItem) are actions with icons, dangerous or disabled.

## Installing

```bash
npx create-bodyshell add glass-dropdown-menu                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-dropdown-menu.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/dropdown_menu.rs`
- `src/components/glass/js/morph.js`
- the components it uses: [glass-stage](glass-stage.md), [glass-swap](glass-swap.md)
- `mod dropdown_menu;` in `src/components/glass/mod.rs`
- `pub use dropdown_menu::{GlassDropdownMenu, GlassMenuItem};` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/morph.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 827:

```rust
#[component]
fn DropdownDemo() -> Element {
    rsx! {
        Demo {
            caption: tr("The press throws the button down, and the menu grows over it from its own glass, coming down from above and settling."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--330",
                Backdrop {
                    Shape { tone: "success", style: "top: 24px; right: 14%; width: 80px; height: 80px; border-radius: 50%" }
                    Shape { tone: "fg", style: "bottom: 24px; left: 12%; width: 128px; height: 56px; border-radius: 9999px" }
                }
                GlassDropdownMenu {
                    label: tr("Options"),
                    trigger: rsx! {
                        GlassSwap { text: tr("Options") }
                        span { class: "glass-demo__muted",
                            Icon { name: IconName::ChevronDown, size: 16 }
                        }
                    },
                    items: vec![
                        GlassMenuItem::action("rename", tr("Rename")).icon(IconName::Pencil),
                        GlassMenuItem::action("duplicate", tr("Duplicate")).icon(IconName::Copy),
                        GlassMenuItem::action("share", tr("Share")).icon(IconName::Share),
                        GlassMenuItem::Separator,
                        GlassMenuItem::action("delete", tr("Delete")).icon(IconName::Trash).danger(),
                    ],
                    // (the demo's actions do nothing)
                    onselect: move |_| {},
                }
            }
        }
    }
}
```
