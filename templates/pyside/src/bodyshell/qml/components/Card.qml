// A card: a surface with a border, a title when it has one, then its content in a column, then its actions in a row
// when it has some (`actions: [Button { … }]`).

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Pane {
    id: card

    property string title
    default property alias content: body.data
    property alias actions: actionRow.data

    Layout.fillWidth: true
    padding: 16

    background: Rectangle {
        radius: 8
        color: theme.surface
        border.color: theme.border
    }

    ColumnLayout {
        anchors.fill: parent
        spacing: 12

        Label {
            Layout.fillWidth: true
            visible: text !== ""
            text: card.title
            font.pixelSize: 15
            font.weight: Font.DemiBold
            elide: Text.ElideRight
        }

        ColumnLayout {
            id: body

            Layout.fillWidth: true
            visible: children.length > 0
            spacing: 12
        }

        RowLayout {
            id: actionRow

            Layout.alignment: Qt.AlignRight
            visible: children.length > 0
            spacing: 8
        }
    }
}
