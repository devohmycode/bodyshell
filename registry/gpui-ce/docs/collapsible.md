# Collapsible

A card whose header shows or hides what is under it: a click, Enter or Space; read as expanded or not (`expander`, `sub`).

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/collapsible.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/collapsible.rs`
- the components it uses: [card](card.md)
- `mod collapsible;` in `src/controls.rs`
- `pub use collapsible::{expander, sub};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 342:

```rust
let group = controls::expander(
    "demo-group",
    p,
    L::Blocks,
    tr("Expandable card"),
    Some(tr("A main setting and its secondary settings")),
    Some(controls::switch("demo-group-switch", p, switch_on, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on))),
    |_| {
        vec![
            controls::sub(p, tr("First secondary setting"), Some(tr("A row with no icon, aligned under the title")), controls::chip(p, if switch_on { tr("On") } else { tr("Off") })),
            controls::sub(p, tr("Second secondary setting"), None, controls::badge(p, tr("Beta"))),
        ]
    },
    cx,
);
```
