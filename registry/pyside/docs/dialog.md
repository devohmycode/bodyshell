# Dialog

Qt Quick's Dialog with a title, content and actions: the focus stays inside, Escape closes it and gives the focus back.

## Installing

```bash
npx create-bodyshell add dialog                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/dialog.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/ModalDialog.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 469:

```qml
Card {
    title: tr["gallery.dialog"]

    RowLayout {
        Layout.fillWidth: true
        spacing: 12

        Button {
            objectName: "gallery-modal-open"
            text: tr["gallery.modal_open"]
            onClicked: modal.open()
        }

        Label {
            objectName: "gallery-modal-answer"
            Layout.fillWidth: true
            text: page.dialogAnswer === "" ? tr["gallery.modal_none"] : tr["gallery.modal_title_now"].arg(page.draftTitle)
            color: theme.textMuted
            elide: Text.ElideRight
        }
    }

    ModalDialog {
        id: modal

        objectName: "gallery-modal"
        title: tr["gallery.modal_title"]
        onAboutToShow: titleField.text = page.draftTitle
        onAccepted: {
            page.draftTitle = titleField.text
            page.dialogAnswer = "saved"
        }
        onRejected: page.dialogAnswer = "cancelled"

        FormField {
            label: tr["gallery.modal_field"]

            TextField {
                id: titleField

                objectName: "gallery-modal-field"
                Layout.fillWidth: true
                focus: true
                onAccepted: modal.accept()
            }
        }

        actions: [
            Button {
                objectName: "gallery-modal-cancel"
                text: tr["gallery.modal_cancel"]
                DialogButtonBox.buttonRole: DialogButtonBox.RejectRole
            },
            AccentButton {
                objectName: "gallery-modal-save"
                text: tr["gallery.modal_save"]
                DialogButtonBox.buttonRole: DialogButtonBox.AcceptRole
            }
        ]
    }
}
```
