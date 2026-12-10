# Switch

Qt Quick's Switch, which tells assistive technology its state in words; Space and its label toggle it.

## Installing

```bash
npx create-bodyshell add switch                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/switch.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/AppStyle/Switch.qml`
- 2 texts in `src/{snake}/locales/en.toml`
- 2 texts in `src/{snake}/locales/fr.toml`
- `Switch 1.0 Switch.qml` in `src/{snake}/qml/AppStyle/qmldir`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 233:

```qml
Card {
    title: tr["gallery.switches"]

    Switch {
        objectName: "gallery-switch"
        text: tr["gallery.switch"]
    }

    Switch {
        text: tr["gallery.switch_disabled"]
        checked: true
        enabled: false
    }
}
```
