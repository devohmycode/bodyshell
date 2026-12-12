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
- its rules in `src/{snake}/components/components.tcss`:
  ```css
  /* ---------------------------------------------------------------- table */
  Table {
      height: auto;
      max-height: 9;
      border: solid $border-blurred;
      background: $background;
      padding: 0;
      margin-bottom: 1;
      &:focus {
          border: solid $border;
          background-tint: $background 0%;
      }
  }

  Table > .datatable--header {
      background: $surface;
      color: $text-muted;
      text-style: bold;
  }

  App.-ascii Table {
      border: ascii $border-blurred;
      &:focus {
          border: ascii $border;
      }
  }
  ```

## Example

From `src/bodyshell/pages/components.py`, line 101:

```python
table = self.query_one("#gallery-table", Table)
table.add_columns(t("gallery.column_name"), t("gallery.column_kind"), t("gallery.column_size"))
for name, kind, size in FILES:
    table.add_row(name, t(kind), size, key=name)
```
