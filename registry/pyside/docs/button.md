# Button

Qt Quick's Button, which Enter presses as Space does: secondary, primary (AccentButton), quiet (flat), danger (DangerButton), disabled, with an icon or an icon alone.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/button.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/AppStyle/Button.qml`
- `src/{snake}/qml/components/AccentButton.qml`
- `src/{snake}/qml/components/DangerButton.qml`
- `Button 1.0 Button.qml` in `src/{snake}/qml/AppStyle/qmldir`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 44:

```qml
Card {
    title: tr["gallery.buttons"]

    Flow {
        Layout.fillWidth: true
        spacing: 8

        AccentButton {
            objectName: "gallery-button-accent"
            text: tr["gallery.button_primary"]
            onClicked: page.presses += 1
        }

        Button {
            objectName: "gallery-button"
            text: tr["gallery.button"]
            onClicked: page.presses += 1
        }

        Button {
            objectName: "gallery-button-flat"
            text: tr["gallery.button_flat"]
            flat: true
            onClicked: page.presses += 1
        }

        DangerButton {
            objectName: "gallery-button-danger"
            text: tr["gallery.button_danger"]
            onClicked: page.presses += 1
        }

        Button {
            text: tr["gallery.button_icon"]
            icon.source: "../icons/components.svg"
            icon.color: palette.buttonText
            onClicked: page.presses += 1
        }

        Button {
            objectName: "gallery-button-icon-only"
            text: tr["gallery.button_icon_only"]
            display: AbstractButton.IconOnly
            icon.source: "../icons/menu.svg"
            icon.color: palette.buttonText
            Accessible.name: text
            onClicked: page.presses += 1

            Tooltip {
                text: tr["gallery.button_icon_only"]
            }
        }

        Button {
            objectName: "gallery-button-disabled"
            text: tr["gallery.button_disabled"]
            enabled: false
        }
    }

    Label {
        objectName: "gallery-presses"
        text: tr["gallery.presses"].arg(page.presses)
        color: theme.textMuted
    }
}
```
