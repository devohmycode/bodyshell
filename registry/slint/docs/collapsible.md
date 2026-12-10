# Collapsible

Collapsible: a header that shows or hides its content, as Windows' expander; a click, Enter or Space opens and closes it, and screen readers hear whether it is open.

## Installing

```bash
npx create-bodyshell add collapsible                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/collapsible.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/collapsible.slint`
- `ui/icons/chevron-down.svg`
- `export { Collapsible } from "components/collapsible.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 658:

```slint
Collapsible {
    title: @tr("Advanced options");
    description: @tr("A click, Enter or Space shows or hides them.");
    CheckBox {
        text: @tr("Keep a copy on this computer");
    }
    CheckBox {
        text: @tr("Send anonymous usage data");
    }
}
```
