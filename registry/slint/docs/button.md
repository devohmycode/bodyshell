# Button

Button: standard (secondary), accent (primary), subtle (quiet) and danger looks, a disabled state, an icon with its text or an icon alone named by `label`, an optional tooltip and an icon after the text; Enter and Space press it.

## Installing

```bash
npx create-bodyshell add button                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/button.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/button.slint`
- the components it uses: [tooltip](tooltip.md)
- `export { Button, ButtonKind } from "components/button.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 121:

```slint
HorizontalLayout {
    spacing: 8px;
    alignment: start;
    Button {
        text: @tr("Standard");
        clicked => {
            GalleryState.clicks += 1;
        }
    }
    Button {
        text: @tr("Accent");
        kind: ButtonKind.accent;
        clicked => {
            GalleryState.clicks += 1;
        }
    }
    Button {
        text: @tr("Subtle");
        kind: ButtonKind.subtle;
        clicked => {
            GalleryState.clicks += 1;
        }
    }
    Button {
        text: @tr("Danger");
        kind: ButtonKind.danger;
        clicked => {
            GalleryState.clicks += 1;
        }
    }
    Button {
        text: @tr("Disabled");
        enabled: false;
    }
    Button {
        text: @tr("New folder");
        icon: @image-url("../icons/add.svg");
        clicked => {
            GalleryState.clicks += 1;
        }
    }
}
Text {
    text: @tr("Pressed {n} time" | "Pressed {n} times" % GalleryState.clicks);
    color: Theme.c.text-secondary;
}
```
