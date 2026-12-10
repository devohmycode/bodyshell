# Tabs

A row of tabs over the panels of one page, the open one marked with the accent: one stop for Tab; the arrows, Home and End move between the tabs.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/tabs.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/tabs.rs`
- `mod tabs;` in `src/controls.rs`
- `pub use tabs::tabs;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 200:

```rust
let tab = demo.tab.min(TAB_LABELS.len() - 1);
let row = controls::tabs("demo-tabs", p, TAB_LABELS.iter().map(|l| SharedString::from(tr(l))).collect(), tab, choose(cx, |this, i| this.demo.tab = i), cx);
let panel = div().id("demo-tab-panel").role(Role::TabPanel).aria_label(tr(TAB_LABELS[tab])).px_3().text_sm().text_color(p.text_secondary).child(tr(TAB_TEXTS[tab]));
page.push(controls::panel(p).child(row).child(panel).into_any_element());
```
