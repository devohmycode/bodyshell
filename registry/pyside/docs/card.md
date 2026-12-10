# Card

A framed group in the theme's surface colour: a title, its content, then optional actions.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/card.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/Card.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 863:

```qml
Card {
    objectName: "gallery-card"
    title: tr["gallery.card"]

    Label {
        Layout.fillWidth: true
        text: tr["gallery.card_body"]
        wrapMode: Text.WordWrap
    }

    actions: [
        Button {
            text: tr["gallery.card_later"]
        },
        AccentButton {
            text: tr["gallery.card_open"]
        }
    ]
}
```
