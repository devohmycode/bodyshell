# Slider

Slider: a value between two bounds, with a step; the arrows, Page Up, Page Down, Home and End move it, and the gallery shows its value beside it.

## Installing

```bash
npx create-bodyshell add slider                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/slider.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/slider.slint`
- `export { Slider } from "components/slider.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 318:

```slint
HorizontalLayout {
    spacing: 16px;
    Slider {
        label: @tr("Volume");
        value <=> root.volume;
    }
    Text {
        text: Math.round(root.volume);
        width: 32px;
        color: Theme.c.text;
        vertical-alignment: center;
        horizontal-alignment: right;
    }
}
```
