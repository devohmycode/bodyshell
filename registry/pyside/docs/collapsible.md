# Collapsible

A header that shows or hides what is under it: a click, Enter or Space; assistive technology hears whether it is open.

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/collapsible.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/Collapsible.qml`
- `src/{snake}/qml/icons/chevron.svg`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 925:

```qml
Card {
    title: tr["gallery.collapsible"]

    Collapsible {
        objectName: "gallery-collapsible"
        title: tr["gallery.collapsible_title"]

        Label {
            objectName: "gallery-collapsible-body"
            Layout.fillWidth: true
            text: tr["gallery.collapsible_body"]
            color: theme.textMuted
            wrapMode: Text.WordWrap
        }
    }
}
```
