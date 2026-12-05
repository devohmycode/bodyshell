// A colour to choose: a round button filled with it, ringed when it is the chosen one.
// Keys: Tab or the left and right arrows move between the colours, Space or Enter chooses.

import QtQuick
import QtQuick.Controls

AbstractButton {
    id: swatch

    property color colour
    property bool selected: false

    implicitWidth: 30
    implicitHeight: 30
    focusPolicy: Qt.StrongFocus
    Accessible.role: Accessible.RadioButton
    Accessible.checkable: true
    Accessible.checked: selected

    // The arrows stay among the colours: the one before or after this one takes the focus, when there is one.
    function step(forward) {
        const neighbour = nextItemInFocusChain(forward)
        if (neighbour.parent === parent && neighbour.colour !== undefined)
            neighbour.forceActiveFocus(forward ? Qt.TabFocusReason : Qt.BacktabFocusReason)
    }

    Keys.onReturnPressed: clicked()
    Keys.onEnterPressed: clicked()
    Keys.onLeftPressed: step(false)
    Keys.onRightPressed: step(true)

    background: Rectangle {
        radius: width / 2
        color: Qt.alpha(swatch.colour, 0)
        border.width: swatch.selected || swatch.visualFocus ? 2 : 0
        border.color: swatch.visualFocus ? theme.text : swatch.colour

        Rectangle {
            anchors.centerIn: parent
            width: 20
            height: 20
            radius: 10
            color: swatch.colour
        }
    }
}
