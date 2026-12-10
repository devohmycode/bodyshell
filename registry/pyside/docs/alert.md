# Alert

A message inside the page: info, success, warning or error with its colour and icon, a title, a text and an optional action.

## Installing

```bash
npx create-bodyshell add alert                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/alert.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/Alert.qml`
- `src/{snake}/qml/icons/error.svg`
- `src/{snake}/qml/icons/info.svg`
- `src/{snake}/qml/icons/success.svg`
- `src/{snake}/qml/icons/warning.svg`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 767:

```qml
Card {
    title: tr["gallery.alert"]

    Alert {
        objectName: "gallery-alert-info"
        kind: "info"
        title: tr["gallery.alert_info_title"]
        text: tr["gallery.alert_info_text"]
    }

    Alert {
        kind: "success"
        title: tr["gallery.alert_success_title"]
        text: tr["gallery.alert_success_text"]
    }

    Alert {
        kind: "warning"
        title: tr["gallery.alert_warning_title"]
        text: tr["gallery.alert_warning_text"]
    }

    Alert {
        objectName: "gallery-alert-error"
        kind: "error"
        title: tr["gallery.alert_error_title"]
        text: tr["gallery.alert_error_text"]
        actionText: tr["gallery.alert_retry"]
    }
}
```
