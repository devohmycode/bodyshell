# Textarea

Qt Quick's TextArea, which grows with its text up to a number of lines and then scrolls, with the label, hint and error of a FormField.

## Installing

```bash
npx create-bodyshell add textarea                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/textarea.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/FormField.qml`
- `src/{snake}/qml/components/GrowingTextArea.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 177:

```qml
Card {
    title: tr["gallery.area"]

    FormField {
        objectName: "gallery-notes"
        label: tr["gallery.notes"]
        hint: tr["gallery.notes_hint"]
        control: notes.area

        GrowingTextArea {
            id: notes

            objectName: "gallery-area-box"
            Layout.fillWidth: true
            area.objectName: "gallery-area"
            placeholderText: tr["gallery.area_placeholder"]
            minimumLines: 2
            maximumLines: 5
        }
    }
}
```
