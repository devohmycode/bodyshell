// One choice among a few, all in sight (radio-group): Qt Quick's RadioButtons, in a column or a row.
// One tab stop for the group, on the chosen button; the arrows move to the next or the previous choice and choose
// it, Space chooses the button in focus. `model` holds the texts of the choices, `label` names the group for
// assistive technology, `activated` tells a choice the user made.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

GridLayout {
    id: group

    property var model: []
    property int currentIndex: -1
    property bool horizontal: false
    property string label

    signal activated(int index)

    columns: horizontal ? Math.max(1, repeater.count) : 1
    columnSpacing: 16
    rowSpacing: 4

    Accessible.role: Accessible.Grouping
    Accessible.name: label

    // Chooses a button, the first again after the last; `focus` moves the keyboard focus to it.
    function choose(index, focus) {
        if (repeater.count === 0)
            return
        const chosen = (index + repeater.count) % repeater.count
        if (chosen !== currentIndex) {
            currentIndex = chosen
            activated(chosen)
        }
        if (focus)
            repeater.itemAt(chosen).forceActiveFocus(Qt.TabFocusReason)
    }

    ButtonGroup {
        id: buttons
    }

    Repeater {
        id: repeater

        model: group.model

        RadioButton {
            required property int index
            required property var modelData

            objectName: group.objectName + "-" + index
            text: modelData
            checked: index === group.currentIndex
            ButtonGroup.group: buttons
            // Tab reaches the chosen button only, or the first when none is chosen.
            focusPolicy: checked || (group.currentIndex < 0 && index === 0) ? Qt.StrongFocus : Qt.ClickFocus

            onToggled: if (checked) group.choose(index, false)

            Keys.onPressed: event => {
                if (event.key === Qt.Key_Down || event.key === Qt.Key_Right)
                    group.choose(index + 1, true)
                else if (event.key === Qt.Key_Up || event.key === Qt.Key_Left)
                    group.choose(index - 1, true)
                else
                    return
                event.accepted = true
            }
        }
    }
}
