# List

Qt Quick's ListView with one or several rows selected in the accent: arrows, Home, End and typing move; Enter or a double click opens a row.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/list.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/ListBox.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 374:

```qml
Card {
    title: tr["gallery.list"]

    ListBox {
        id: list

        objectName: "gallery-list"
        Layout.fillWidth: true
        Layout.preferredHeight: 6 * rowHeight + 2
        label: tr["gallery.list"]
        multiple: true
        selection: [0]
        model: [tr["gallery.colour_1"], tr["gallery.colour_2"], tr["gallery.colour_3"], tr["gallery.colour_4"], tr["gallery.colour_5"], tr["gallery.colour_6"], tr["gallery.colour_7"], tr["gallery.colour_8"]]
        onActivated: index => page.opened = model[index]
    }

    Label {
        objectName: "gallery-picked"
        Layout.fillWidth: true
        text: tr["gallery.list_picked"].arg(list.selection.map(row => list.model[row]).join(", "))
        color: theme.textMuted
        elide: Text.ElideRight
    }

    Label {
        objectName: "gallery-opened"
        Layout.fillWidth: true
        text: page.opened === "" ? tr["gallery.list_hint"] : tr["gallery.list_opened"].arg(page.opened)
        color: theme.textMuted
        elide: Text.ElideRight
    }
}
```
