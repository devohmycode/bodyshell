# Card

Card: a setting card in the theme's tile colour, with an icon, a title and a description on the left and its controls on the right; Panel holds its content under its title.

## Installing

```bash
npx create-bodyshell add card                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/card.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/card.slint`
- `export { Card, Panel } from "components/card.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 301:

```slint
Card {
    title: @tr("Notifications");
    description: @tr("A setting card: its control sits on the right.");
    Switch {
        label: @tr("Notifications");
        checked: true;
    }
}
```
