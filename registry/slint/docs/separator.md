# Separator

Separator: a line in the divider colour, horizontal or vertical.

## Installing

```bash
npx create-bodyshell add separator                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/separator.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/separator.slint`
- `export { Separator } from "components/separator.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 628:

```slint
Separator { }
HorizontalLayout {
    spacing: 12px;
    alignment: start;
    height: 20px;
    Text {
        text: @tr("Edit");
        color: Theme.c.text;
        vertical-alignment: center;
    }
    Separator {
        orientation: Orientation.vertical;
    }
    Text {
        text: @tr("View");
        color: Theme.c.text;
        vertical-alignment: center;
    }
    Separator {
        orientation: Orientation.vertical;
    }
    Text {
        text: @tr("Help");
        color: Theme.c.text;
        vertical-alignment: center;
    }
}
```
