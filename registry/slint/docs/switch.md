# Switch

Switch: on or off, applied at once, read as a switch with its state; a click on it or its text, or Space, toggles it.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/switch.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/switch.slint`
- `export { Switch } from "components/switch.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 305:

```slint
Switch {
    label: @tr("Notifications");
    checked: true;
}
```
