# Tooltip

Qt Quick's ToolTip, shown after a short delay on hover and on keyboard focus, hidden by Escape.

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/tooltip.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/Tooltip.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 628:

```qml
Card {
    title: tr["gallery.tooltip"]

    Button {
        objectName: "gallery-tooltip-target"
        text: tr["gallery.tooltip_target"]

        Tooltip {
            objectName: "gallery-tooltip"
            text: tr["gallery.tooltip_text"]
        }
    }
}
```
