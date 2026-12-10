# Radio group

RadioGroup: one choice among a few, all in sight; Tab reaches the group once and the arrows move the choice.

## Installing

```bash
npx create-bodyshell add radio-group                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/radio-group.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/radio-group.slint`
- `export { RadioGroup } from "components/radio-group.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 275:

```slint
RadioGroup {
    label: @tr("Size");
    options: [@tr("Small"), @tr("Medium"), @tr("Large")];
    current-index: 1;
}
```
