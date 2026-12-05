// A row of the navigation pane: the icon and the name of a page. The current page carries the accent's mark.
// Keys: Tab or the arrows move between the rows, Space or Enter opens the page.

import QtQuick
import QtQuick.Controls

ItemDelegate {
    id: item

    // One entry of shell.pages: key, title (a catalogue key), icon, source.
    required property var page
    property bool folded: false
    readonly property bool current: shell.page === page.key

    objectName: "nav-" + page.key
    implicitHeight: 40
    // A row of a list leaves the focus to its list; these rows are buttons of their own.
    focusPolicy: Qt.StrongFocus
    leftPadding: folded ? 0 : 10
    rightPadding: folded ? 0 : 10
    spacing: 12
    text: tr[page.title]
    font.weight: current ? Font.DemiBold : Font.Normal
    icon.source: page.icon
    icon.color: current ? theme.accent : theme.text
    icon.width: 20
    icon.height: 20
    display: folded ? AbstractButton.IconOnly : AbstractButton.TextBesideIcon

    ToolTip.visible: folded && hovered
    ToolTip.delay: 400
    ToolTip.text: text

    // The arrows stay among the rows: the row before or after this one takes the focus, when there is one.
    function step(forward) {
        const neighbour = nextItemInFocusChain(forward)
        if (neighbour.parent === parent && neighbour.page !== undefined)
            neighbour.forceActiveFocus(forward ? Qt.TabFocusReason : Qt.BacktabFocusReason)
    }

    onClicked: shell.page = page.key
    Keys.onReturnPressed: clicked()
    Keys.onEnterPressed: clicked()
    Keys.onUpPressed: step(false)
    Keys.onDownPressed: step(true)

    background: Rectangle {
        radius: 6
        color: item.current ? Qt.alpha(theme.accent, 0.16) : item.hovered || item.down ? Qt.alpha(theme.text, 0.07) : Qt.alpha(theme.text, 0)
        border.width: item.visualFocus ? 2 : 0
        border.color: theme.accent

        Rectangle {
            anchors.verticalCenter: parent.verticalCenter
            visible: item.current
            width: 3
            height: 18
            radius: 1.5
            color: theme.accent
        }
    }
}
