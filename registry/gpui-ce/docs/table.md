# Table

Rows and columns under a header that stays in sight; a header sorts by its column, rows are selected with the mouse and the arrows (`table`, `Column`, `Sort`).

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/table.json   # in any gpui_ce_kit 0.3.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/table.rs`
- `mod table;` in `src/controls.rs`
- `pub use table::{Column, Sort, table};` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 196:

```rust
let columns = [Column::new(tr("Name")), Column::new(tr("Kind")).width(140.), Column::new(tr("Size (KB)")).width(110.).numeric()];
let cells: Vec<Vec<SharedString>> = FILES.iter().map(|(name, _, kind, size)| vec![tr(name).into(), tr(kind).into(), size.to_string().into()]).collect();
let table = controls::table("demo-table", p, &columns, &cells, sort, row, pick(cx, |this, s: Sort| this.demo.sort = Some(s)), pick(cx, |this, r: usize| this.demo.row = Some(r)), window, cx);
```
