# Drop-down menu

A menu opened from a button (ARIA menu button): actions, separators, ticked items, disabled items and their shortcuts (aria-keyshortcuts); the arrows go round it, Home, End and the first letters move too, Enter or Space chooses, Escape or Tab closes it and gives the focus back.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/dropdown-menu.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/dropdown_menu.css`
- `src/components/dropdown_menu.rs`
- the components it uses: [button](button.md)
- `mod dropdown_menu;` in `src/components/mod.rs`
- `pub use dropdown_menu::{DropdownMenu, MenuItem};` in `src/components/mod.rs`
- `include_str!("dropdown_menu.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 463:

```rust
#[component]
fn MenuDemo() -> Element {
    let mut hidden_files = use_signal(|| false);
    let mut last = use_signal(String::new);
    let file_menu = vec![
        MenuItem::action("new", tr("New")).shortcut("Ctrl+N"),
        MenuItem::action("open", tr("Open…")).shortcut("Ctrl+O"),
        MenuItem::Separator,
        MenuItem::check("hidden", tr("Show hidden files"), hidden_files()),
        MenuItem::Separator,
        MenuItem::action("export", tr("Export as PDF")).disabled(),
        MenuItem::action("delete", tr("Delete")).shortcut("Del"),
    ];
    let more_menu = vec![MenuItem::action("share", tr("Share")), MenuItem::action("duplicate", tr("Duplicate"))];
    let label_of = |id: &str| -> &'static str {
        match id {
            "new" => tr("New"),
            "open" => tr("Open…"),
            "hidden" => tr("Show hidden files"),
            "delete" => tr("Delete"),
            "share" => tr("Share"),
            _ => tr("Duplicate"),
        }
    };
    rsx! {
        SettingCard {
            icon: IconName::Ellipsis,
            title: tr("Drop-down menu"),
            description: tr("The arrows go round its items; Enter chooses; Escape closes it"),
            below: rsx! {
                div { class: "gallery-row",
                    DropdownMenu {
                        label: tr("File"),
                        items: file_menu,
                        onselect: move |id: String| {
                            if id == "hidden" {
                                hidden_files.toggle();
                            }
                            last.set(label_of(&id).to_string());
                        },
                    }
                    DropdownMenu {
                        label: tr("More actions"),
                        icon: IconName::Ellipsis,
                        icon_only: true,
                        items: more_menu,
                        onselect: move |id: String| last.set(label_of(&id).to_string()),
                    }
                }
                if !last().is_empty() {
                    p { class: "gallery-output", {tr_with("Chosen: {item}", &[("item", &last())])} }
                }
            },
        }
    }
}
```
