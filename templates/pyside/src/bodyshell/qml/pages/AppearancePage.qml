// The Appearance page: theme, accent colour and language. A change applies at once and is saved by `shell`.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

import "../components"

ScrollPage {
    id: page

    title: tr["appearance.title"]
    intro: tr["appearance.intro"]

    Card {
        SettingRow {
            label: tr["appearance.theme"]
            hint: tr["appearance.theme_hint"]

            RadioButton {
                objectName: "theme-system"
                text: tr["theme.system"]
                checked: shell.themeMode === "system"
                onToggled: shell.themeMode = "system"
            }

            RadioButton {
                objectName: "theme-light"
                text: tr["theme.light"]
                checked: shell.themeMode === "light"
                onToggled: shell.themeMode = "light"
            }

            RadioButton {
                objectName: "theme-dark"
                text: tr["theme.dark"]
                checked: shell.themeMode === "dark"
                onToggled: shell.themeMode = "dark"
            }
        }

        SettingRow {
            label: tr["appearance.accent"]
            hint: tr["appearance.accent_hint"]

            Flow {
                // Nine colours in a row when there is room for them.
                Layout.fillWidth: true
                Layout.preferredWidth: 9 * 30 + 8 * spacing
                Layout.maximumWidth: 9 * 30 + 8 * spacing
                spacing: 4

                Swatch {
                    objectName: "accent-own"
                    colour: theme.ownAccent
                    selected: shell.accentColor === ""
                    Accessible.name: tr["appearance.accent_own"]
                    ToolTip.visible: hovered
                    ToolTip.delay: 600
                    ToolTip.text: tr["appearance.accent_own"]
                    onClicked: shell.accentColor = ""
                }

                Repeater {
                    model: shell.accents

                    Swatch {
                        required property string modelData

                        objectName: "accent-" + modelData.substring(1)
                        colour: modelData
                        selected: shell.accentColor === modelData
                        Accessible.name: modelData
                        onClicked: shell.accentColor = modelData
                    }
                }
            }

            TextField {
                objectName: "accent-code"
                implicitWidth: 92
                placeholderText: tr["appearance.accent_placeholder"]
                text: shell.accentColor
                maximumLength: 7
                Accessible.name: tr["appearance.accent_code"]
                validator: RegularExpressionValidator {
                    regularExpression: /#[0-9a-fA-F]{6}/
                }
                // Enter, or leaving the field with a whole code, sets the colour; the field then shows the
                // setting again, which an unfinished code leaves as it was.
                onEditingFinished: {
                    shell.accentColor = text
                    text = Qt.binding(() => shell.accentColor)
                }
                onActiveFocusChanged: {
                    if (!activeFocus)
                        text = Qt.binding(() => shell.accentColor)
                }
            }
        }

        SettingRow {
            label: tr["appearance.language"]
            hint: tr["appearance.language_hint"]

            ComboBox {
                id: language

                objectName: "language"
                implicitWidth: 180
                textRole: "name"
                valueRole: "code"
                model: [{
                        "code": "system",
                        "name": tr["language.system"]
                    }].concat(shell.languages)
                currentIndex: model.findIndex(entry => entry.code === shell.language)
                Accessible.name: tr["appearance.language"]
                onActivated: shell.language = currentValue
            }
        }
    }

    Card {
        SettingRow {
            label: tr["appearance.restore"]
            hint: tr["appearance.restore_hint"]

            Button {
                objectName: "restore"
                text: tr["appearance.restore"]
                onClicked: restoreDialog.open()
            }
        }

        SettingRow {
            label: tr["appearance.settings_file"]
            hint: tr["appearance.settings_file_hint"].arg(shell.configVariable)
        }

        Label {
            objectName: "settings-file"
            Layout.fillWidth: true
            text: shell.settingsFile
            color: theme.textMuted
            font.pixelSize: 12
            wrapMode: Text.WrapAnywhere
        }

        Label {
            objectName: "save-error"
            Layout.fillWidth: true
            visible: shell.saveError !== ""
            text: tr["appearance.save_failed"].arg(shell.saveError)
            color: theme.danger
            wrapMode: Text.WordWrap
        }
    }

    Card {
        SettingRow {
            label: tr["commands.compact"]

            Switch {
                objectName: "compact"
                Accessible.name: tr["commands.compact"]
                checked: shell.compact
                onToggled: shell.compact = checked
            }
        }

        SettingRow {
            label: tr["commands.motion"]

            Switch {
                objectName: "reduce-motion"
                Accessible.name: tr["commands.motion"]
                checked: shell.reduceMotion
                onToggled: shell.reduceMotion = checked
            }
        }
    }

    ConfirmDialog {
        id: restoreDialog

        objectName: "restore-dialog"
        title: tr["appearance.restore_title"]
        message: tr["appearance.restore_message"]
        confirmText: tr["appearance.restore_confirm"]
        cancelText: tr["appearance.restore_cancel"]
        onAccepted: shell.restoreDefaults()
    }
}
