// A question with two answers, over the window; `accepted` and `rejected` tell which one was given.
// Keys: Tab moves between the buttons, Space or Enter presses the one in focus, Escape cancels.
// It opens with the focus on the answer that changes nothing; the other answer wears the danger colour.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Dialog {
    id: dialog

    property string message
    property string confirmText
    property string cancelText

    parent: Overlay.overlay
    anchors.centerIn: parent
    width: Math.min(440, parent ? parent.width - 48 : 440)
    padding: 20
    topPadding: 8
    modal: true
    focus: true
    closePolicy: Popup.CloseOnEscape

    onOpened: cancel.forceActiveFocus(Qt.TabFocusReason)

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
        Label {
            Layout.fillWidth: true
            text: dialog.message
            color: theme.textMuted
            wrapMode: Text.WordWrap
        }
    }

    footer: DialogButtonBox {
        alignment: Qt.AlignRight
        padding: 20
        topPadding: 8
        spacing: 8

        background: Item {}

        Button {
            id: cancel

            objectName: "dialog-cancel"
            text: dialog.cancelText
            DialogButtonBox.buttonRole: DialogButtonBox.RejectRole
        }

        DangerButton {
            objectName: "dialog-confirm"
            text: dialog.confirmText
            DialogButtonBox.buttonRole: DialogButtonBox.AcceptRole
        }
    }
}
