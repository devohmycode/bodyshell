# Tooltip

A short text under a control, shown after a short delay on hover and on keyboard focus, hidden by Escape. The Button has one (`tooltip`); another control holds a TooltipTrigger, and ui/app.slint lays the TooltipLayer over the window.

## Installing

```bash
npx create-bodyshell add tooltip                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/tooltip.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/tooltip.slint`
- `export { TooltipState, TooltipTrigger, TooltipLayer } from "components/tooltip.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 169:

```slint
HorizontalLayout {
    spacing: 8px;
    alignment: start;
    Button {
        icon: @image-url("../icons/add.svg");
        label: @tr("Add");
        tooltip: @tr("Add a folder");
        kind: ButtonKind.subtle;
        clicked => {
            GalleryState.clicks += 1;
        }
    }
    Button {
        icon: @image-url("../icons/close.svg");
        label: @tr("Remove");
        tooltip: @tr("Remove the selected folder");
        kind: ButtonKind.subtle;
        clicked => {
            GalleryState.clicks += 1;
        }
    }
    Text {
        text: @tr("Point at an icon or reach it with Tab: its tooltip shows after a moment; Escape hides it.");
        color: Theme.c.text-secondary;
        vertical-alignment: center;
        wrap: word-wrap;
    }
}
```
