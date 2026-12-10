# Checkbox

CheckBox: on, off or mixed (`mixed`, for a box over others when only some are ticked), with a disabled state; a click on the box or its text, or Space, toggles it, and a mixed box becomes ticked.

## Installing

```bash
npx create-bodyshell add checkbox                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/checkbox.json   # in any slint =1.19.1 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `ui/components/checkbox.slint`
- `ui/icons/check.svg`
- 1 text in `locales/fr/LC_MESSAGES/{slug}.po`
- `export { CheckBox } from "components/checkbox.slint";` in `ui/components.slint`

## Example

From `ui/pages/gallery.slint`, line 240:

```slint
CheckBox {
    text: @tr("Send me the news");
}
CheckBox {
    text: @tr("An option that cannot change");
    checked: true;
    enabled: false;
}
reports := CheckBox {
    text: @tr("Every report");
    mixed: true;
    toggled(on) => {
        root.daily = on;
        root.weekly = on;
    }
}
VerticalLayout {
    padding-left: 28px;
    CheckBox {
        text: @tr("Daily report");
        checked <=> root.daily;
        toggled => {
            root.tally();
        }
    }
    CheckBox {
        text: @tr("Weekly report");
        checked <=> root.weekly;
        toggled => {
            root.tally();
        }
    }
}
```
