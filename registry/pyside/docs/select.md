# Select

Qt Quick's ComboBox, opened by Enter, Space or Alt+Down; the arrows and the first letters move, Escape closes it without changing the value.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/select.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/AppStyle/ComboBox.qml`
- `ComboBox 1.0 ComboBox.qml` in `src/{snake}/qml/AppStyle/qmldir`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 263:

```qml
Card {
    title: tr["gallery.select"]

    FormField {
        label: tr["gallery.fruit"]

        ComboBox {
            objectName: "gallery-combo"
            implicitWidth: 220
            model: [tr["gallery.combo_apple"], tr["gallery.combo_pear"], tr["gallery.combo_plum"], tr["gallery.combo_peach"]]
        }
    }
}
```
