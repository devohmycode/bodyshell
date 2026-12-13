# Table

A table in a box, with a header row: ↑ ↓ (k j), Home and End move the selected row, a click selects the row under it. Its columns are laid out by FTXUI's Table.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/table.json   # in any ftxui 7.0.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/table.cpp`
- `src/components/table.hpp`
- `src/components/table.cpp` in `cmake/Components.cmake`

## Example

From `src/pages/components.cpp`, line 166:

```cpp
table_->title = tr("gallery.table.title");
table_->header = {tr("gallery.table.file"), tr("gallery.table.lines"), tr("gallery.table.kind")};
table_->width = std::min(width, 48);
doc.add(table_->Render(), kTable);
```
