# Table

A table in a box with a header row (DataTable): ↑ ↓ (k j), Home and End move the selected row.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/table.json   # in any ratatui 0.30.2 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/components/table.rs`
- `pub mod table;` in `src/components/mod.rs`

## Example

From `src/pages/components.rs`, line 114:

```rust
let w = width.min(48);
let focused = app.focused(1);
let rows: Vec<Vec<String>> = FILES.iter().map(|r| r.iter().map(|c| c.to_string()).collect()).collect();
doc.push(g.table.height(), Some(1), move |a, b| {
    let header = [tr("File"), tr("Lines"), tr("Kind")];
    let widths = [Constraint::Fill(1), Constraint::Length(6), Constraint::Length(9)];
    g.table.render(Rect { width: w, ..a }, b, t, focused, tr("Files"), &header, &rows, &widths);
});
doc.targets((0, 0), g.table.rows(w));
```
