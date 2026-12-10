# Dropdown menu

A Button that opens Qt Quick's Menu: Actions with their shortcuts, separators, a checked and a disabled item; Escape closes it.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/dropdown-menu.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/DropdownMenu.qml`
- `src/{snake}/qml/icons/chevron.svg`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 570:

```qml
Card {
    title: tr["gallery.menu"]

    RowLayout {
        Layout.fillWidth: true
        spacing: 12

        DropdownMenu {
            id: dropdown

            objectName: "gallery-menu"
            text: tr["gallery.menu_open"]
            menu.objectName: "gallery-menu-popup"

            Action {
                objectName: "gallery-menu-rename"
                text: tr["gallery.menu_rename"]
                shortcut: "ctrl+e"
                onTriggered: page.menuChoice = text
            }

            Action {
                text: tr["gallery.menu_duplicate"]
                shortcut: "ctrl+d"
                onTriggered: page.menuChoice = text
            }

            MenuSeparator {}

            Action {
                objectName: "gallery-menu-hidden"
                text: tr["gallery.menu_hidden"]
                checkable: true
                checked: page.showHidden
                onTriggered: page.showHidden = checked
            }

            MenuSeparator {}

            Action {
                text: tr["gallery.menu_delete"]
                shortcut: "ctrl+del"
                enabled: false
            }
        }

        Label {
            objectName: "gallery-menu-chosen"
            Layout.fillWidth: true
            text: page.menuChoice === "" ? tr["gallery.menu_none"] : tr["gallery.menu_chosen"].arg(page.menuChoice)
            color: theme.textMuted
            elide: Text.ElideRight
        }
    }
}
```
