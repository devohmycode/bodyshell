# Slider

Qt Quick's Slider with a step: the arrows move a step, Page Up and Page Down a tenth of the range, Home and End to its ends.

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/slider.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/AppStyle/Slider.qml`
- `Slider 1.0 Slider.qml` in `src/{snake}/qml/AppStyle/qmldir`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 279:

```qml
Card {
    title: tr["gallery.ranges"]

    FormField {
        label: tr["gallery.volume"]
        hint: tr["gallery.volume_hint"]

        RowLayout {
            Layout.fillWidth: true
            spacing: 12

            Slider {
                id: slider

                objectName: "gallery-slider"
                Layout.fillWidth: true
                from: 0
                to: 100
                stepSize: 5
                value: 40
                Accessible.name: tr["gallery.volume"]
            }

            Label {
                objectName: "gallery-percent"
                Layout.preferredWidth: 48
                text: tr["gallery.percent"].arg(Math.round(slider.value))
                horizontalAlignment: Text.AlignRight
            }
        }
    }

    FormField {
        label: tr["gallery.copies"]

        SpinBox {
            objectName: "gallery-spin"
            from: 0
            to: 10
            value: 3
            editable: true
        }
    }
}
```
