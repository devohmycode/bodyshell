// A field with its label (text-field, textarea): the label above Qt Quick's control, a hint or an error under it.
// The control is the field's content: `FormField { label: …; hint: …; TextField { … } }`. A click on the label puts
// the focus in the control; the label names the control for assistive technology and the hint or the error
// describes it. An error replaces the hint, in the danger colour, and outlines the control.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

ColumnLayout {
    id: field

    property string label
    property string hint
    property string error
    // The control the label focuses and names: the first item of the content, unless another one is given.
    property Item control: holder.children.length > 0 ? holder.children[0] : null
    default property alias content: holder.data

    readonly property bool invalid: error !== ""
    readonly property bool enabledControl: control === null || control.enabled

    Layout.fillWidth: true
    spacing: 4

    function name() {
        if (!control)
            return
        control.Accessible.name = Qt.binding(() => field.label)
        control.Accessible.description = Qt.binding(() => field.invalid ? field.error : field.hint)
    }

    onControlChanged: name()
    Component.onCompleted: name()

    Label {
        objectName: "field-label"
        Layout.fillWidth: true
        visible: text !== ""
        text: field.label
        color: field.enabledControl ? theme.text : theme.textDisabled
        elide: Text.ElideRight

        TapHandler {
            onTapped: {
                if (field.control && field.control.enabled)
                    field.control.forceActiveFocus(Qt.MouseFocusReason)
            }
        }
    }

    Item {
        Layout.fillWidth: true
        implicitWidth: holder.implicitWidth
        implicitHeight: holder.implicitHeight

        ColumnLayout {
            id: holder

            width: parent.width
            spacing: 0
        }

        // The outline of a control in error, drawn over its own border.
        Rectangle {
            anchors.fill: holder
            visible: field.invalid
            color: "transparent"
            radius: 2
            border.width: 1
            border.color: theme.danger
        }
    }

    Label {
        objectName: "field-note"
        Layout.fillWidth: true
        visible: text !== ""
        text: field.invalid ? field.error : field.hint
        color: field.invalid ? theme.danger : field.enabledControl ? theme.textMuted : theme.textDisabled
        font.pixelSize: 12
        wrapMode: Text.WordWrap
    }
}
