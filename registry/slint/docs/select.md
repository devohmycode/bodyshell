# Select

Select: one choice from a list in a popup. A click, Enter, Space, Alt+Down or the arrows open it; there the arrows, Page Up, Page Down, Home, End and the first letters of a choice move the highlight, Enter or a click choose it, and Escape closes the list without changing the value.

## Installing

```bash
npx create-bodyshell add select                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/select.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/select.slint`
- `ui/icons/chevron-down.svg`
- `export { Select } from "components/select.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 282:

```slint
HorizontalLayout {
    spacing: 12px;
    Select {
        label: @tr("Country");
        placeholder: @tr("Choose a country");
        options: root.countries;
        current-index <=> root.country;
        max-width: 280px;
    }
    Text {
        text: root.country < 0 ? @tr("Open the list with a click, Enter or Alt+Down, or type the first letters.") : @tr("Chosen: {}", root.countries[root.country]);
        color: Theme.c.text-secondary;
        vertical-alignment: center;
        wrap: word-wrap;
    }
}
```
