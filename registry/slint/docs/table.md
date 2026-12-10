# Table

Slint's StandardTableView in its Fluent style, exported by ui/components/table.slint: the header stays while the rows scroll, a click on a header sorts by its column (the page sorts the rows: the gallery asks Rust, which sorts numbers as numbers), and the mouse and the arrows select a row.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/table.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/table.slint`
- `export { StandardTableView } from "components/table.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 434:

```slint
StandardTableView {
    height: 220px;
    columns: [{ title: @tr("Planet") }, { title: @tr("Diameter (km)") }, { title: @tr("Distance from the Sun (million km)") }];
    rows: root.sort-column < 0 ? root.planets : GalleryState.sort-rows(root.planets, root.sort-column, root.sort-ascending);
    sort-ascending(column) => {
        root.sort-column = column;
        root.sort-ascending = true;
    }
    sort-descending(column) => {
        root.sort-column = column;
        root.sort-ascending = false;
    }
}
Text {
    text: @tr("A click on a header sorts by its column; the arrows move the selected row.");
    color: Theme.c.text-secondary;
    wrap: word-wrap;
}
```
