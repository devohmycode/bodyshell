# Separator

Qt Quick's ToolSeparator in the theme's border colour, horizontal or vertical.

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/separator.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/Separator.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 885:

```qml
Card {
    title: tr["gallery.separator"]

    Label {
        text: tr["gallery.separator_above"]
    }

    Separator {
        objectName: "gallery-separator"
    }

    RowLayout {
        Layout.preferredHeight: 24
        spacing: 12

        Label {
            text: tr["gallery.separator_one"]
        }

        Separator {
            objectName: "gallery-separator-vertical"
            orientation: Qt.Vertical
        }

        Label {
            text: tr["gallery.separator_two"]
        }

        Separator {
            orientation: Qt.Vertical
        }

        Label {
            text: tr["gallery.separator_three"]
        }
    }
}
```
