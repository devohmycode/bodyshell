// What a page shows when it has nothing yet (empty-state): an icon, a title, a text and an optional action
// (`actionText`, then `action`), in the middle of the space it is given.

import QtQuick
import QtQuick.Controls
import QtQuick.Controls.impl
import QtQuick.Layouts

ColumnLayout {
    id: empty

    property url icon: "../icons/empty.svg"
    property string title
    property string text
    property string actionText

    signal action

    Layout.fillWidth: true
    spacing: 8

    Accessible.role: Accessible.Grouping
    Accessible.name: title

    IconImage {
        Layout.alignment: Qt.AlignHCenter
        Layout.bottomMargin: 4
        source: empty.icon
        sourceSize: Qt.size(40, 40)
        color: theme.textMuted
    }

    Label {
        Layout.fillWidth: true
        horizontalAlignment: Text.AlignHCenter
        text: empty.title
        font.pixelSize: 16
        font.weight: Font.DemiBold
        wrapMode: Text.WordWrap
    }

    Label {
        Layout.fillWidth: true
        horizontalAlignment: Text.AlignHCenter
        visible: text !== ""
        text: empty.text
        color: theme.textMuted
        wrapMode: Text.WordWrap
    }

    Button {
        objectName: empty.objectName + "-action"
        Layout.alignment: Qt.AlignHCenter
        Layout.topMargin: 4
        visible: empty.actionText !== ""
        text: empty.actionText
        onClicked: empty.action()
    }
}
