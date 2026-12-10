# List

ListBox: a list of texts, one row selected or several (`multiple`), marked in the accent; the arrows, Page Up, Page Down, Home, End and the first letters of an item move the selection, Ctrl and Shift with a click or the keys select several rows, Ctrl+A all of them, and Enter or a double click opens the row.

## Installing

```bash
npx create-bodyshell add list                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/list.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/list-box.slint`
- `export { ListBox } from "components/list-box.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 399:

```slint
ListBox {
    label: @tr("Folders");
    items: root.folders;
    visible-rows: 4;
    current-index <=> root.folder;
    activated(index) => {
        root.opened = index;
    }
}
Text {
    text: root.opened < 0 ? @tr("Double-click a folder, or press Enter, to open it.") : @tr("Opened: {}", root.folders[root.opened]);
    color: Theme.c.text-secondary;
    wrap: word-wrap;
}
// several rows at once
ListBox {
    label: @tr("Labels");
    items: root.labels;
    multiple: true;
    selected <=> root.picked;
    visible-rows: 6;
}
Text {
    text: @tr("In the labels, Ctrl+click or Space adds a label or takes it out, Shift+click or Shift with the arrows selects a span, Ctrl+A selects them all. In both lists, the first letters of an item jump to it.");
    color: Theme.c.text-secondary;
    wrap: word-wrap;
}
```
