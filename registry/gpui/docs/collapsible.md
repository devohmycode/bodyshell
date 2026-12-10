# Collapsible

A card whose header shows or hides the rows under it: a press, Enter or Space opens and closes it, and assistive technology hears whether it is open.

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/collapsible.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/collapsible.rs`
- the components it uses: [card](card.md)
- `mod collapsible;` in `src/controls.rs`
- `pub use collapsible::{expander, sub};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 414:

```rust
page.push(controls::expander(
    "demo-group",
    p,
    L::Blocks,
    tr("Expandable card"),
    Some(tr("A main setting and its secondary settings")),
    Some(controls::switch("demo-group-switch", p, switch_on, act(cx, |this, _| this.demo.switch_on = !this.demo.switch_on))),
    |_| {
        vec![
            controls::sub(p, tr("First secondary setting"), Some(tr("A row without an icon, aligned under the title")), controls::chip(p, if switch_on { tr("Active") } else { tr("Inactive") })),
            controls::sub(p, tr("Second secondary setting"), None, controls::badge(p, tr("Beta"))),
        ]
    },
    cx,
));
```
