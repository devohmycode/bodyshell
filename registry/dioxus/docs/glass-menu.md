# Glass menu

A menu of liquid glass: the button's own glass pours down into the menu, the side facing it first, and runs back when it closes; an item can open a submenu.

## Installing

```bash
npx create-bodyshell add glass-menu                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/glass-menu.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/glass/js/menu.js`
- `src/components/glass/menu.rs`
- the components it uses: [glass-dropdown-menu](glass-dropdown-menu.md), [glass-stage](glass-stage.md)
- `mod menu;` in `src/components/glass/mod.rs`
- `pub use menu::GlassMenu;` in `src/components/glass/mod.rs`
- `"{\n", include_str!("js/menu.js"), "}\n",` in `src/components/glass/mod.rs`

## Example

From `src/pages/glass.rs`, line 908:

```rust
#[component]
fn MenuDemo() -> Element {
    rsx! {
        Demo {
            caption: tr("The button's own glass pours down into the menu, the side facing it first, and runs back. Point at Move to for its submenu."),
            GlassStage { class: "glass-demo__stage glass-demo__stage--370 glass-demo__stage--top",
                Backdrop {
                    Shape { tone: "warning", style: "top: 30%; left: 8%; width: 160px; height: 96px; rotate: -6deg; border-radius: 16px" }
                    Shape { tone: "muted", style: "right: 8%; bottom: 32px; width: 96px; height: 96px; border-radius: 50%" }
                }
                GlassMenu {
                    icon: IconName::Ellipsis,
                    label: tr("More"),
                    items: vec![
                        GlassMenuItem::action("save", tr("Save to library")).icon(IconName::Bookmark),
                        GlassMenuItem::action("share", tr("Share")).icon(IconName::Share),
                        GlassMenuItem::action("download", tr("Download")).icon(IconName::Download),
                        GlassMenuItem::action("move", tr("Move to"))
                            .icon(IconName::Folder)
                            .submenu(vec![
                                GlassMenuItem::action("favourites", tr("Favourites")),
                                GlassMenuItem::action("archives", tr("Archives")),
                                GlassMenuItem::action("new-folder", tr("New folder…")),
                            ]),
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
