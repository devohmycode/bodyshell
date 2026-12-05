// A header that shows or hides what is under it (collapsible): `Collapsible { title: …; expanded: true; … }`.
// A click on the header, Enter or Space opens or closes it; assistive technology hears whether it is open.

import QtQuick
import QtQuick.Controls
import QtQuick.Controls.impl
import QtQuick.Layouts

ColumnLayout {
    id: collapsible

    property string title
    property bool expanded: false
    default property alias content: body.data
    property alias header: header

    Layout.fillWidth: true
    spacing: 4

    ItemDelegate {
        id: header

        objectName: collapsible.objectName + "-header"
        Layout.fillWidth: true
        text: collapsible.title
        focusPolicy: Qt.StrongFocus
        leftPadding: 6

        Accessible.role: Accessible.Button
        Accessible.name: text
        Accessible.expandable: true
        Accessible.expanded: collapsible.expanded

        contentItem: RowLayout {
            spacing: 8

            IconImage {
                source: "../icons/chevron.svg"
                sourceSize: Qt.size(16, 16)
                rotation: collapsible.expanded ? 90 : 0
                color: theme.text
            }

            Label {
                Layout.fillWidth: true
                text: header.text
                font.weight: Font.DemiBold
                elide: Text.ElideRight
            }
        }

        onClicked: collapsible.expanded = !collapsible.expanded
        Keys.onReturnPressed: click()
        Keys.onEnterPressed: click()
    }

    ColumnLayout {
        id: body

        Layout.fillWidth: true
        Layout.leftMargin: 30
        visible: collapsible.expanded
        spacing: 8
    }
}
