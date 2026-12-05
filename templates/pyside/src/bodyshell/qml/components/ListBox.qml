// A list of items, one or several selected (list): Qt Quick's ListView in a frame.
// Keys: the arrows, Page Up, Page Down, Home and End move and select; typing the first letters of a row goes to it;
// Enter opens the current row, as a double click does (`activated`). With `multiple`, Ctrl+click and Ctrl+Space add a
// row to the selection or take it out, and Shift with a click or an arrow selects every row from the last one picked.
// The selection wears the accent; the current row is outlined while the list has the focus.

import QtQuick
import QtQuick.Controls

Frame {
    id: box

    property var model: []
    property bool multiple: false
    // The selected rows, by index, in increasing order.
    property var selection: []
    property alias currentIndex: view.currentIndex
    property alias view: view
    property string label
    property int rowHeight: 34

    // Where a range selected with Shift starts.
    property int anchorIndex: 0
    property string typed: ""

    signal activated(int index)

    padding: 1

    background: Rectangle {
        radius: 6
        color: theme.surface
        border.color: view.activeFocus ? theme.accent : theme.border
    }

    function isSelected(index) {
        return selection.indexOf(index) >= 0
    }

    function textOf(index) {
        return String(model[index])
    }

    // Moves to a row; `extend` selects from the anchor, `keep` leaves the selection as it is.
    function moveTo(index, extend, keep) {
        if (view.count === 0)
            return
        const row = Math.max(0, Math.min(view.count - 1, index))
        view.currentIndex = row
        view.positionViewAtIndex(row, ListView.Contain)
        if (multiple && extend) {
            const rows = []
            for (let i = Math.min(anchorIndex, row); i <= Math.max(anchorIndex, row); ++i)
                rows.push(i)
            selection = rows
        } else if (!(multiple && keep)) {
            selection = [row]
            anchorIndex = row
        }
    }

    function toggle(index) {
        selection = isSelected(index) ? selection.filter(row => row !== index) : selection.concat([index]).sort((a, b) => a - b)
        anchorIndex = index
    }

    // Goes to the first row, from the current one on, whose text starts with what was typed lately; the same letter
    // typed again goes to the next row that starts with it.
    function search(character) {
        typed = typing.running ? typed + character : character
        typing.restart()
        const repeated = typed.length > 1 && typed.split("").every(letter => letter === typed[0])
        const wanted = (repeated ? typed[0] : typed).toLocaleLowerCase()
        const count = view.count
        const start = typed.length > 1 && !repeated ? view.currentIndex : view.currentIndex + 1
        for (let step = 0; step < count; ++step) {
            const row = (start + step) % count
            if (textOf(row).toLocaleLowerCase().startsWith(wanted)) {
                moveTo(row, false, false)
                return
            }
        }
    }

    Timer {
        id: typing

        interval: 800
        onTriggered: box.typed = ""
    }

    ListView {
        id: view

        objectName: box.objectName + "-view"
        readonly property int page: Math.max(1, Math.floor(height / box.rowHeight) - 1)

        anchors.fill: parent
        clip: true
        focus: true
        activeFocusOnTab: true
        keyNavigationEnabled: false
        boundsBehavior: Flickable.StopAtBounds
        model: box.model
        currentIndex: 0

        Accessible.role: Accessible.List
        Accessible.name: box.label

        ScrollBar.vertical: ScrollBar {}

        Keys.onPressed: event => {
            const shift = (event.modifiers & Qt.ShiftModifier) !== 0
            const ctrl = (event.modifiers & Qt.ControlModifier) !== 0
            const moves = {
                [Qt.Key_Up]: view.currentIndex - 1,
                [Qt.Key_Down]: view.currentIndex + 1,
                [Qt.Key_PageUp]: view.currentIndex - view.page,
                [Qt.Key_PageDown]: view.currentIndex + view.page,
                [Qt.Key_Home]: 0,
                [Qt.Key_End]: view.count - 1
            }
            if (moves[event.key] !== undefined) {
                box.moveTo(moves[event.key], shift, ctrl)
            } else if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
                if (view.currentIndex >= 0)
                    box.activated(view.currentIndex)
            } else if (event.key === Qt.Key_Space && box.multiple && ctrl) {
                box.toggle(view.currentIndex)
            } else if (event.key === Qt.Key_Space && !typing.running) {
                box.moveTo(view.currentIndex, false, false)
            } else if (event.text !== "" && (event.text.trim() !== "" || typing.running) && !ctrl) {
                box.search(event.text)
            } else {
                return
            }
            event.accepted = true
        }

        delegate: Rectangle {
            id: row

            required property int index
            required property var modelData
            readonly property bool selected: box.isSelected(index)

            objectName: box.objectName + "-row-" + index
            width: ListView.view.width
            implicitHeight: box.rowHeight
            color: selected ? theme.accent : hover.hovered ? theme.background : "transparent"

            Accessible.role: Accessible.ListItem
            Accessible.name: label.text
            Accessible.selected: selected

            Label {
                id: label

                anchors.fill: parent
                leftPadding: 10
                rightPadding: 10
                verticalAlignment: Text.AlignVCenter
                text: row.modelData
                color: row.selected ? theme.accentText : theme.text
                elide: Text.ElideRight
            }

            // The current row, while the list has the focus.
            Rectangle {
                anchors.fill: parent
                visible: row.ListView.isCurrentItem && view.activeFocus
                color: "transparent"
                border.width: 1
                border.color: row.selected ? theme.accentText : theme.accent
            }

            HoverHandler {
                id: hover
            }

            TapHandler {
                id: tap

                onTapped: {
                    view.forceActiveFocus(Qt.MouseFocusReason)
                    const modifiers = tap.point.modifiers
                    if (box.multiple && (modifiers & Qt.ControlModifier)) {
                        view.currentIndex = row.index
                        box.toggle(row.index)
                    } else {
                        box.moveTo(row.index, (modifiers & Qt.ShiftModifier) !== 0, false)
                    }
                }
                onDoubleTapped: box.activated(row.index)
            }
        }
    }
}
