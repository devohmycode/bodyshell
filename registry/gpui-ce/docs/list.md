# List

Items with one or several selected, in the accent: the arrows, Home, End and the first letters move, Enter or a double click opens (`list`, `Selection`).

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/list.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/list.rs`
- `mod list;` in `src/controls.rs`
- `pub use list::{ListRow, Selection, list};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 187:

```rust
let rows: Vec<ListRow> = FILES.iter().map(|(name, icon, _, size)| ListRow::new(tr(name)).icon(*icon).detail(tr_with("{size} KB", &[("size", size)]))).collect();
let opened = pick(cx, |this, i: usize| this.demo.last_action = tr_with("Opened: {item}", &[("item", &tr(FILES[i.min(5)].0))]).into());
let list = controls::list("demo-list", p, &rows, &list, true, pick(cx, |this, s: Selection| this.demo.list = s), opened, window, cx);
let list = controls::panel(p)
    .child(list)
    .child(div().text_xs().text_color(p.text_secondary).child(tr("Ctrl or Shift and a click select several; Enter or a double click opens one.")));
```
