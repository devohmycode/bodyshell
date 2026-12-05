// One notification of a ToastHost (toast): its kind's colour and icon, its text and an optional action.
// It goes away after `duration` milliseconds, and stays while the pointer rests on it. It never takes the focus, not
// even when its action is clicked; assistive technology reads it out when it appears.

import QtQuick
import QtQuick.Controls
import QtQuick.Controls.impl
import QtQuick.Layouts

Rectangle {
    id: toast

    // "info", "success", "warning" or "error".
    property string kind: "info"
    property string text
    property string actionText
    property int duration: 5000
    readonly property color tone: kind === "success" ? theme.success : kind === "warning" ? theme.warning : kind === "error" ? theme.danger : theme.accent
    readonly property bool hovered: hover.hovered

    signal action
    signal expired

    implicitWidth: 360
    implicitHeight: row.implicitHeight + 24
    radius: 8
    color: theme.surface
    border.color: theme.shade

    Accessible.role: Accessible.AlertMessage
    Accessible.name: text

    Component.onCompleted: Accessible.announce(text, kind === "error" ? Accessible.Assertive : Accessible.Polite)

    HoverHandler {
        id: hover
    }

    Timer {
        // Stopped while the pointer rests on the toast, started again from the beginning when it leaves.
        interval: toast.duration
        running: !toast.hovered
        onTriggered: toast.expired()
    }

    Rectangle {
        width: 4
        height: parent.height - 16
        anchors.left: parent.left
        anchors.leftMargin: 6
        anchors.verticalCenter: parent.verticalCenter
        radius: 2
        color: toast.tone
    }

    RowLayout {
        id: row

        anchors.fill: parent
        anchors.leftMargin: 20
        anchors.rightMargin: 12
        spacing: 12

        IconImage {
            source: "../icons/" + toast.kind + ".svg"
            sourceSize: Qt.size(20, 20)
            color: toast.tone
        }

        Label {
            Layout.fillWidth: true
            text: toast.text
            wrapMode: Text.WordWrap
        }

        Button {
            objectName: toast.objectName + "-action"
            visible: toast.actionText !== ""
            text: toast.actionText
            flat: true
            focusPolicy: Qt.NoFocus
            palette.buttonText: theme.accent
            onClicked: toast.action()
        }
    }
}
