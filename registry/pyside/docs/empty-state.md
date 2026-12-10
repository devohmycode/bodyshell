# Empty state

What a page shows when it has nothing yet: an icon, a title, a text and an optional action.

## Installing

```bash
npx create-bodyshell add empty-state                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/empty-state.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/EmptyState.qml`
- `src/{snake}/qml/icons/empty.svg`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 840:

```qml
Card {
    title: tr["gallery.empty"]

    EmptyState {
        objectName: "gallery-empty"
        Layout.topMargin: 8
        Layout.bottomMargin: 8
        title: tr["gallery.empty_title"]
        text: tr["gallery.empty_text"]
        actionText: tr["gallery.empty_action"]
    }
}
```
