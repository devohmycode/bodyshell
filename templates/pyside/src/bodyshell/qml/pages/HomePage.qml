// The Home page: what the app is and where to start. Replace it with what your app does.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

import "../components"

ScrollPage {
    title: tr["home.title"].arg(shell.name)
    intro: tr["home.intro"]

    GridLayout {
        Layout.fillWidth: true
        columns: width < 560 ? 1 : 2
        columnSpacing: 16
        rowSpacing: 16
        uniformCellWidths: true

        Card {
            Layout.fillHeight: true
            title: tr["home.card_shell_title"]

            Label {
                Layout.fillWidth: true
                text: tr["home.card_shell_body"]
                color: theme.textMuted
                wrapMode: Text.WordWrap
            }

            Item {
                Layout.fillHeight: true
            }
        }

        Card {
            Layout.fillHeight: true
            title: tr["home.card_theme_title"]

            Label {
                Layout.fillWidth: true
                text: tr["home.card_theme_body"]
                color: theme.textMuted
                wrapMode: Text.WordWrap
            }

            Button {
                objectName: "home-appearance"
                text: tr["home.open_appearance"]
                onClicked: shell.page = "appearance"
            }
        }
    }

    // @bodyshell:if gallery
    Card {
        title: tr["home.card_components_title"]

        Label {
            Layout.fillWidth: true
            text: tr["home.card_components_body"]
            color: theme.textMuted
            wrapMode: Text.WordWrap
        }

        Button {
            objectName: "home-components"
            text: tr["home.open_components"]
            onClicked: shell.page = "components"
        }
    }
    // @bodyshell:end

    Card {
        title: tr["home.start_title"]

        Repeater {
            model: [tr["home.step_rename"], tr["home.step_pages"]]

            RowLayout {
                id: step

                required property string modelData

                Layout.fillWidth: true
                spacing: 8

                Label {
                    Layout.alignment: Qt.AlignTop
                    text: "•"
                    color: theme.accent
                }

                Label {
                    Layout.fillWidth: true
                    text: step.modelData
                    wrapMode: Text.WordWrap
                }
            }
        }
    }
}
