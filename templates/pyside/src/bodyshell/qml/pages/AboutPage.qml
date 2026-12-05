// The About page: the app's name and version, what it runs on, and its licences.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

import "../components"

ScrollPage {
    title: tr["about.title"]

    Card {
        RowLayout {
            Layout.fillWidth: true
            spacing: 16

            Image {
                Layout.preferredWidth: 64
                Layout.preferredHeight: 64
                source: "../icons/app.png"
                sourceSize: Qt.size(128, 128)
                smooth: true
            }

            ColumnLayout {
                Layout.fillWidth: true
                spacing: 2

                Label {
                    objectName: "about-name"
                    Layout.fillWidth: true
                    text: shell.name
                    font.pixelSize: 20
                    font.weight: Font.DemiBold
                    elide: Text.ElideRight
                }

                Label {
                    objectName: "about-version"
                    text: tr["about.version"].arg(shell.version)
                    color: theme.textMuted
                }

                Label {
                    Layout.fillWidth: true
                    Layout.topMargin: 4
                    text: tr["about.intro"]
                    wrapMode: Text.WordWrap
                }
            }
        }
    }

    Card {
        title: tr["about.runtime"]

        Label {
            objectName: "about-runtime"
            Layout.fillWidth: true
            text: tr["about.runtime_value"].arg(shell.qtVersion).arg(shell.pysideVersion).arg(shell.pythonVersion)
            wrapMode: Text.WordWrap
        }

        Label {
            Layout.fillWidth: true
            text: tr["about.settings_file"].arg(shell.settingsFile)
            color: theme.textMuted
            wrapMode: Text.WrapAnywhere
        }
    }

    Card {
        title: tr["about.licences"]

        Label {
            Layout.fillWidth: true
            text: tr["about.licences_app"]
            wrapMode: Text.WordWrap
        }

        Label {
            Layout.fillWidth: true
            text: tr["about.licences_qt"]
            wrapMode: Text.WordWrap
        }
    }
}
