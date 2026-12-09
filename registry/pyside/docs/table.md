# Table

Qt Quick's TableView under a HorizontalHeaderView: the header stays in sight, a column's header sorts by it, a click or the arrows select a row.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/table.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/DataTable.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 409:

```qml
Card {
    title: tr["gallery.table"]

    DataTable {
        id: table

        objectName: "gallery-table"
        Layout.fillWidth: true
        label: tr["gallery.table"]
        titles: [tr["gallery.table_name"], tr["gallery.table_kind"], tr["gallery.table_size"]]
        widths: [0.45, 0.33, 0.22]
        ascendingText: tr["gallery.sorted_up"]
        descendingText: tr["gallery.sorted_down"]
        visibleRows: 5

        model: TableModel {
            TableModelColumn {
                display: "name"
            }

            TableModelColumn {
                display: "kind"
            }

            TableModelColumn {
                display: "size"
            }

            rows: [
                { "name": "notes.txt", "kind": tr["gallery.kind_text"], "size": 12 },
                { "name": "budget.ods", "kind": tr["gallery.kind_sheet"], "size": 88 },
                { "name": "report.pdf", "kind": tr["gallery.kind_document"], "size": 420 },
                { "name": "photo.jpg", "kind": tr["gallery.kind_picture"], "size": 2300 },
                { "name": "archive.zip", "kind": tr["gallery.kind_archive"], "size": 9100 },
                { "name": "cover.png", "kind": tr["gallery.kind_picture"], "size": 640 },
                { "name": "letter.odt", "kind": tr["gallery.kind_document"], "size": 36 },
                { "name": "todo.txt", "kind": tr["gallery.kind_text"], "size": 2 }
            ]
        }
    }

    Label {
        objectName: "gallery-table-picked"
        Layout.fillWidth: true
        text: table.currentRow < 0 ? tr["gallery.table_none"] : tr["gallery.table_picked"].arg(table.model.getRow(table.currentRow).name)
        color: theme.textMuted
        elide: Text.ElideRight
    }
}
```
