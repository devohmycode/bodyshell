# Tabs

The ARIA tabs pattern: the open tab is marked, the arrows, Home and End open the next tab and move the focus to it, one tab stop for the row, then the panel.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/tabs.json   # in any dioxus =0.7.10 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/tabs.css`
- `src/components/tabs.rs`
- `mod tabs;` in `src/components/mod.rs`
- `pub use tabs::Tabs;` in `src/components/mod.rs`
- `include_str!("tabs.css"),` in `src/components/mod.rs`

## Example

From `src/pages/gallery.rs`, line 305:

```rust
#[component]
fn TabsDemo() -> Element {
    let mut tab = use_signal(|| 0usize);
    let tabs = vec![tr("Overview").to_string(), tr("Activity").to_string(), tr("Settings").to_string()];
    let panel = match tab() {
        0 => tr("The overview: what matters at a glance."),
        1 => tr("The activity: what happened lately."),
        _ => tr("The settings: what can be changed here."),
    };
    rsx! {
        SettingCard {
            icon: IconName::PanelLeft,
            title: tr("Tabs"),
            description: tr("The left and right arrows open the next tab"),
            below: rsx! {
                Tabs { id: "gallery-tabs", label: tr("Tabs"), tabs, selected: tab(), onselect: move |i| tab.set(i),
                    p { style: "margin: 0", "{panel}" }
                }
            },
        }
    }
}
```
