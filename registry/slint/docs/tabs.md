# Tabs

Tabs: a row of tabs over the panel of the selected one, given as children; the selected tab is marked in the accent, Tab reaches the row once, on the selected tab, the left and right arrows, Home and End move between the tabs and Enter or Space opens one; a click opens a tab and gives the row the focus. Slint's TabWidget does neither of the last two.

## Installing

```bash
npx create-bodyshell add tabs                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/tabs.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/tabs.slint`
- `export { Tabs } from "components/tabs.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 367:

```slint
tabs := Tabs {
    label: @tr("Document settings");
    titles: [@tr("General"), @tr("Sharing"), @tr("Advanced")];
    if tabs.current-index == 0: Panel {
        Text {
            text: @tr("The left and right arrows move between the tabs; Enter or Space opens the one under the focus.");
            color: Theme.c.text;
            wrap: word-wrap;
        }
    }
    if tabs.current-index == 1: Panel {
        Text {
            text: @tr("Only you can see this document.");
            color: Theme.c.text;
            wrap: word-wrap;
        }
    }
    if tabs.current-index == 2: Panel {
        Text {
            text: @tr("Nothing to change here yet.");
            color: Theme.c.text;
            wrap: word-wrap;
        }
    }
}
```
