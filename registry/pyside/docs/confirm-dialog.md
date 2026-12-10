# Confirm dialog

A dialog that asks before an action: the focus on the safe answer, the other in the danger colour, Escape cancels.

## Installing

```bash
npx create-bodyshell add confirm-dialog                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/confirm-dialog.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/ConfirmDialog.qml`
- `src/{snake}/qml/components/DangerButton.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 533:

```qml
Card {
    title: tr["gallery.confirm"]

    RowLayout {
        Layout.fillWidth: true
        spacing: 12

        Button {
            objectName: "gallery-dialog-open"
            text: tr["gallery.dialog_open"]
            onClicked: confirm.open()
        }

        Label {
            objectName: "gallery-answer"
            Layout.fillWidth: true
            text: page.answer === "confirmed" ? tr["gallery.dialog_confirmed"] : page.answer === "cancelled" ? tr["gallery.dialog_cancelled"] : tr["gallery.dialog_none"]
            color: theme.textMuted
            elide: Text.ElideRight
        }
    }

    ConfirmDialog {
        id: confirm

        objectName: "gallery-dialog"
        title: tr["gallery.dialog_title"]
        message: tr["gallery.dialog_message"]
        confirmText: tr["gallery.dialog_confirm"]
        cancelText: tr["gallery.dialog_cancel"]
        onAccepted: page.answer = "confirmed"
        onRejected: page.answer = "cancelled"
    }
}
```
