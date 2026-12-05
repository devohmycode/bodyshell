// A message inside the page (alert): info, success, warning or error, each with its colour and its icon, a title, a
// text and an optional action (`actionText`, then `action`).

import QtQuick
import QtQuick.Controls
import QtQuick.Controls.impl
import QtQuick.Layouts

Rectangle {
    id: alert

    // "info", "success", "warning" or "error".
    property string kind: "info"
    property string title
    property string text
    property string actionText
    readonly property color tone: kind === "success" ? theme.success : kind === "warning" ? theme.warning : kind === "error" ? theme.danger : theme.accent

    signal action

    Layout.fillWidth: true
    implicitWidth: row.implicitWidth + 32
    implicitHeight: row.implicitHeight + 24
    radius: 6
    color: Qt.tint(theme.surface, Qt.alpha(tone, 0.08))
    border.color: Qt.alpha(tone, 0.6)

    Accessible.role: Accessible.AlertMessage
    Accessible.name: title
    Accessible.description: text

    Rectangle {
        width: 4
        height: parent.height
        radius: 2
        color: alert.tone
    }

    RowLayout {
        id: row

        anchors.fill: parent
        anchors.leftMargin: 18
        anchors.rightMargin: 12
        anchors.topMargin: 12
        anchors.bottomMargin: 12
        spacing: 12

        IconImage {
            Layout.alignment: Qt.AlignTop
            source: "../icons/" + alert.kind + ".svg"
            sourceSize: Qt.size(20, 20)
            color: alert.tone
        }

        ColumnLayout {
            Layout.fillWidth: true
            spacing: 2

            Label {
                Layout.fillWidth: true
                visible: text !== ""
                text: alert.title
                font.weight: Font.DemiBold
                wrapMode: Text.WordWrap
            }

            Label {
                Layout.fillWidth: true
                visible: text !== ""
                text: alert.text
                wrapMode: Text.WordWrap
            }
        }

        Button {
            objectName: alert.objectName + "-action"
            Layout.alignment: Qt.AlignVCenter
            visible: alert.actionText !== ""
            text: alert.actionText
            onClicked: alert.action()
        }
    }
}
