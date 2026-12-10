# Text field

Qt Quick's TextField in a FormField: its label above, which focuses and names it, a placeholder, and a hint or an error under it.

## Installing

```bash
npx create-bodyshell add text-field                 # in a project made by create-bodyshell (pyside)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/pyside/text-field.json   # in any pyside6-essentials >=6.12.1,<6.13 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `src/{snake}/qml/components/FormField.qml`

## Example

From `src/bodyshell/qml/pages/ComponentsPage.qml`, line 113:

```qml
Card {
    title: tr["gallery.fields"]

    FormField {
        objectName: "gallery-name"
        label: tr["gallery.name"]
        hint: tr["gallery.name_hint"]

        TextField {
            id: field

            objectName: "gallery-field"
            Layout.fillWidth: true
            placeholderText: tr["gallery.field_placeholder"]
        }
    }

    Label {
        objectName: "gallery-echo"
        Layout.fillWidth: true
        text: field.text === "" ? tr["gallery.field_empty"] : tr["gallery.field_echo"].arg(field.text)
        color: theme.textMuted
        elide: Text.ElideRight
    }

    FormField {
        objectName: "gallery-email"
        label: tr["gallery.email"]
        hint: tr["gallery.email_hint"]
        error: email.text !== "" && email.text.indexOf("@") < 0 ? tr["gallery.email_error"] : ""

        TextField {
            id: email

            objectName: "gallery-email-field"
            Layout.fillWidth: true
            placeholderText: tr["gallery.email_placeholder"]
        }
    }

    FormField {
        label: tr["gallery.password"]

        TextField {
            Layout.fillWidth: true
            echoMode: TextInput.Password
        }
    }

    FormField {
        label: tr["gallery.field_disabled"]
        hint: tr["gallery.field_disabled_hint"]

        TextField {
            objectName: "gallery-field-disabled"
            Layout.fillWidth: true
            enabled: false
            text: tr["gallery.field_disabled_value"]
        }
    }
}
```
