// A window over the app (dialog): Qt Quick's Dialog with a title, its content and its actions
// (`actions: [Button { … }]`, each with its DialogButtonBox.buttonRole). While it is open the focus stays inside:
// Tab goes round its controls. Escape closes it (rejected), and the focus goes back to what had it.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Dialog {
    id: dialog

    default property alias content: body.data
    property alias actions: buttons.contentData

    parent: Overlay.overlay
    anchors.centerIn: parent
    width: Math.min(480, parent ? parent.width - 48 : 480)
    padding: 20
    topPadding: 8
    modal: true
    focus: true
    closePolicy: Popup.CloseOnEscape

    background: Rectangle {
        radius: 8
        color: theme.surface
        border.color: theme.border
    }

    header: Label {
        text: dialog.title
        padding: 20
        bottomPadding: 0
        font.pixelSize: 16
        font.weight: Font.DemiBold
        wrapMode: Text.WordWrap
    }

    contentItem: ColumnLayout {
        id: body

        spacing: 12
    }

    footer: DialogButtonBox {
        id: buttons

        alignment: Qt.AlignRight
        padding: 20
        topPadding: 8
        spacing: 8

        background: Item {}
    }
}
