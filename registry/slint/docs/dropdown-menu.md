# Dropdown menu

DropdownMenu: a button that opens a menu of `MenuEntry` items, with separators, a checked item, a disabled item and shortcuts shown on the right. Enter, Space or Down open it on its first item; the arrows, Home and End move, Enter or a click choose, and Escape closes it and gives the focus back to the button.

## Installing

```bash
npx create-bodyshell add dropdown-menu                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/dropdown-menu.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/dropdown-menu.slint`
- `ui/icons/check.svg`
- `ui/icons/chevron-down.svg`
- the components it uses: [button](button.md)
- `export { DropdownMenu, MenuEntry } from "components/dropdown-menu.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 495:

```slint
HorizontalLayout {
    spacing: 12px;
    alignment: start;
    DropdownMenu {
        text: @tr("File");
        entries: [
            { text: @tr("New"), shortcut: @tr("Ctrl+N") },
            { text: @tr("Open…"), shortcut: @tr("Ctrl+O") },
            { separator: true },
            { text: @tr("Word wrap"), checkable: true, checked: root.wrap },
            { separator: true },
            { text: @tr("Print…"), shortcut: @tr("Ctrl+P"), disabled: true },
        ];
        activated(index) => {
            if (index == 3) {
                root.wrap = !root.wrap;
            }
            root.chosen = index == 0 ? @tr("New") : index == 1 ? @tr("Open…") : @tr("Word wrap");
        }
    }
    Text {
        text: root.chosen == "" ? @tr("Open the menu with a click, Enter or Down.") : @tr("Chosen: {}", root.chosen);
        color: Theme.c.text-secondary;
        vertical-alignment: center;
        wrap: word-wrap;
    }
}
```
