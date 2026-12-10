# Toast

Notifications in the corner that go away after a few seconds or stay while hovered: info, success, warning, error, an optional action.

## Installing

```bash
npx create-bodyshell add toast                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/toast.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/Toast.qml`
- `src/{snake}/qml/components/ToastHost.qml`
- `src/{snake}/qml/icons/error.svg`
- `src/{snake}/qml/icons/info.svg`
- `src/{snake}/qml/icons/success.svg`
- `src/{snake}/qml/icons/warning.svg`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 722:

```qml
Card {
    title: tr["gallery.toast"]

    Flow {
        Layout.fillWidth: true
        spacing: 8

        Button {
            objectName: "gallery-toast-info"
            text: tr["gallery.kind_info"]
            onClicked: toasts.show("info", tr["gallery.toast_info"])
        }

        Button {
            objectName: "gallery-toast-success"
            text: tr["gallery.kind_success"]
            onClicked: toasts.show("success", tr["gallery.toast_success"], tr["gallery.toast_undo"], () => page.undone = true)
        }

        Button {
            text: tr["gallery.kind_warning"]
            onClicked: toasts.show("warning", tr["gallery.toast_warning"])
        }

        Button {
            text: tr["gallery.kind_error"]
            onClicked: toasts.show("error", tr["gallery.toast_error"])
        }
    }

    Label {
        objectName: "gallery-undone"
        text: page.undone ? tr["gallery.toast_undone"] : tr["gallery.toast_hint"]
        color: theme.textMuted
    }

    ToastHost {
        id: toasts

        objectName: "gallery-toasts"
    }
}
```
