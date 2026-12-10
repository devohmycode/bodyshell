# Checkbox

Qt Quick's CheckBox, dressed by the window's palette: on, off and mixed (tristate), its label toggling it too, Space.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/checkbox.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/AppStyle/CheckBox.qml`
- `CheckBox 1.0 CheckBox.qml` in `src/{snake}/qml/AppStyle/qmldir`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 209:

```qml
Card {
    title: tr["gallery.checkboxes"]

    CheckBox {
        objectName: "gallery-check"
        text: tr["gallery.check"]
    }

    CheckBox {
        objectName: "gallery-check-mixed"
        text: tr["gallery.check_partial"]
        tristate: true
        checkState: Qt.PartiallyChecked
    }

    CheckBox {
        text: tr["gallery.check_disabled"]
        checked: true
        enabled: false
    }
}
```
