# Radio group

Qt Quick's RadioButtons in a group with one tab stop, on the chosen one; the arrows move to the next or previous choice and choose it.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/radio-group.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/RadioGroup.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 250:

```qml
Card {
    title: tr["gallery.radios"]

    RadioGroup {
        objectName: "gallery-radio"
        label: tr["gallery.delivery"]
        model: [tr["gallery.radio_one"], tr["gallery.radio_two"], tr["gallery.radio_three"]]
        currentIndex: 0
    }
}
```
