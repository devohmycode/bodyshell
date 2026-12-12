# Table

A table in a box with a header row and a row cursor (Table, on Textual's DataTable): ↑ ↓ (k j) move, ← → scroll a wide table, Enter picks the row (RowSelected).

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/table.json   # in any textual >=8.2.8,<8.3 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/components/table.py`
- 2 texts in `src/{snake}/locales/en.toml`
- 2 texts in `src/{snake}/locales/fr.toml`
- `from .table import Table` in `src/{snake}/components/__init__.py`
- `"Table",` in `src/{snake}/components/__init__.py`
- `/* ---------------------------------------------------------------- table */` in `src/{snake}/components/components.tcss`
- `Table {` in `src/{snake}/components/components.tcss`
- `height: auto;` in `src/{snake}/components/components.tcss`
- `max-height: 9;` in `src/{snake}/components/components.tcss`
- `border: solid $border-blurred;` in `src/{snake}/components/components.tcss`
- `background: $background;` in `src/{snake}/components/components.tcss`
- `padding: 0;` in `src/{snake}/components/components.tcss`
- `margin-bottom: 1;` in `src/{snake}/components/components.tcss`
- `&:focus {` in `src/{snake}/components/components.tcss`
- `border: solid $border;` in `src/{snake}/components/components.tcss`
- `background-tint: $background 0%;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `Table > .datatable--header {` in `src/{snake}/components/components.tcss`
- `background: $surface;` in `src/{snake}/components/components.tcss`
- `color: $text-muted;` in `src/{snake}/components/components.tcss`
- `text-style: bold;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `App.-ascii Table {` in `src/{snake}/components/components.tcss`
- `border: ascii $border-blurred;` in `src/{snake}/components/components.tcss`
- `&:focus {` in `src/{snake}/components/components.tcss`
- `border: ascii $border;` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`
- `}` in `src/{snake}/components/components.tcss`

## Example

From `src/bodyshell/pages/components.py`, line 101:

```python
table = self.query_one("#gallery-table", Table)
table.add_columns(t("gallery.column_name"), t("gallery.column_kind"), t("gallery.column_size"))
for name, kind, size in FILES:
    table.add_row(name, t(kind), size, key=name)
```
