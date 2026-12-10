# Table

Rows and columns under a header that stays in sight: a press on a column's header sorts by it, a press or the arrows select a row. gpui-component's DataTable, its rows given by a delegate, dressed in the palette.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/table.json   # in any gpui-kit 0.12.0 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/controls/table.rs`
- `mod table;` in `src/controls.rs`
- `pub use table::table;` in `src/controls.rs`

## Example

From `src/pages/components.rs`, line 229:

```rust
page.push(div().w_full().h(px(240.)).child(controls::table(&shell.files, tr("Files"))).into_any_element());
```
