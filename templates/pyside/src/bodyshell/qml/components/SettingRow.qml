// A setting: its name and a hint on the left, its control on the right. In a narrow window the control goes below.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

GridLayout {
    id: row

    property string label
    property string hint
    default property alias control: slot.data

    Layout.fillWidth: true
    columns: width < 600 ? 1 : 2
    columnSpacing: 24
    rowSpacing: 8

    // The control keeps its width; the name and the hint take what is left and wrap.
    ColumnLayout {
        Layout.fillWidth: true
        Layout.preferredWidth: 1
        spacing: 2

        Label {
            Layout.fillWidth: true
            text: row.label
            wrapMode: Text.WordWrap
        }

        Label {
            Layout.fillWidth: true
            visible: text !== ""
            text: row.hint
            color: theme.textMuted
            font.pixelSize: 12
            wrapMode: Text.WordWrap
        }
    }

    RowLayout {
        id: slot

        Layout.alignment: (row.columns === 1 ? Qt.AlignLeft : Qt.AlignRight) | Qt.AlignVCenter
        spacing: 8
    }
}
