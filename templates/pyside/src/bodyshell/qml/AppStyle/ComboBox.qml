// The app's drop-down list (select): Fusion's own, opened by Enter and Alt+Down as it is by Space.
// Fusion already moves with the arrows and by a first letter typed, and Escape closes the list without changing the
// value. Here several letters typed in a row go to the item that starts with them, and Enter opens the list when the
// key comes up: Qt closes an open list when Enter comes up.

import QtQuick
import QtQuick.Controls.Fusion as Fusion

Fusion.ComboBox {
    id: control

    readonly property bool closedList: !popup.visible && !editable
    // The letters typed lately; a pause empties it.
    property string typed: ""

    Timer {
        id: typing

        interval: 800
        onTriggered: control.typed = ""
    }

    Keys.onPressed: event => {
        if (!closedList)
            return
        if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
            event.accepted = true
        } else if (event.key === Qt.Key_Down && (event.modifiers & Qt.AltModifier)) {
            popup.open()
            event.accepted = true
        } else if (event.text.trim() !== "" && !(event.modifiers & (Qt.ControlModifier | Qt.AltModifier))) {
            typed = typing.running ? typed + event.text : event.text
            typing.restart()
            // One letter is Fusion's: the next item that starts with it.
            const found = typed.length > 1 ? find(typed, Qt.MatchStartsWith) : -1
            if (found >= 0) {
                // Step by step, as the arrows do: a binding on currentIndex stays, and `activated` tells the move.
                for (let step = 0; step < count && currentIndex !== found; ++step) {
                    if (found > currentIndex)
                        incrementCurrentIndex()
                    else
                        decrementCurrentIndex()
                }
                event.accepted = true
            }
        }
    }

    Keys.onReleased: event => {
        if (closedList && (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) && !event.isAutoRepeat) {
            popup.open()
            event.accepted = true
        }
    }
}
