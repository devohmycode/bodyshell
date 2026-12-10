# Tabs

Qt Quick's TabBar and TabButtons: the selected tab marked, one tab stop for the row, the arrows moving between the tabs.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/tabs.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/AppStyle/TabButton.qml`
- `TabButton 1.0 TabButton.qml` in `src/{snake}/qml/AppStyle/qmldir`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 326:

```qml
Card {
    title: tr["gallery.tabs"]

    TabBar {
        id: tabs

        objectName: "gallery-tabs"
        Layout.fillWidth: true

        TabButton {
            objectName: "gallery-tab-one"
            text: tr["gallery.tab_one"]
        }

        TabButton {
            objectName: "gallery-tab-two"
            text: tr["gallery.tab_two"]
        }

        TabButton {
            objectName: "gallery-tab-three"
            text: tr["gallery.tab_three"]
        }
    }

    StackLayout {
        Layout.fillWidth: true
        currentIndex: tabs.currentIndex

        Label {
            text: tr["gallery.tab_one_body"]
            wrapMode: Text.WordWrap
        }

        Label {
            text: tr["gallery.tab_two_body"]
            wrapMode: Text.WordWrap
        }

        Label {
            text: tr["gallery.tab_three_body"]
            wrapMode: Text.WordWrap
        }
    }
}
```
