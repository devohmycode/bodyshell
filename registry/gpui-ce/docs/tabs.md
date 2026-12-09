# Tabs

A row that switches between panels: the chosen tab marked, one Tab stop, the arrows move between tabs; with words or icons (`tabs`, `tabs_icons`).

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/tabs.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/tabs.rs`
- `mod tabs;` in `src/controls.rs`
- `pub use tabs::{tabs, tabs_icons};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 181:

```rust
let tabs = controls::panel(p)
    .child(h_flex().child(controls::tabs("demo-tabs", p, &TAB_LABELS.map(tr), tab, pick(cx, |this, i: usize| this.demo.tab = i))))
    .child(div().text_sm().text_color(p.text_secondary).child(tr(TAB_TEXTS[tab.min(2)])));
```
