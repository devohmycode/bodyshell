// A page: its title, a line under it, then its content in a column that scrolls.
// The column follows the focus: a control reached with Tab is scrolled into view.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

ScrollView {
    id: page

    property string title
    property string intro
    default property alias content: column.data

    contentWidth: availableWidth
    contentHeight: column.implicitHeight + 2 * column.y
    clip: true

    // A spacing or language change can move the focused control outside the viewport.
    onContentHeightChanged: Qt.callLater(function() {
        if (page.visible && page.Window.window)
            page.reveal(page.Window.window.activeFocusItem)
    })

    // Scrolls just enough to show an item of the page, with a margin around it.
    function reveal(item) {
        let inside = false
        for (let ancestor = item; ancestor; ancestor = ancestor.parent) {
            if (ancestor === column) {
                inside = true
                break
            }
        }
        if (!inside)
            return
        const flickable = page.contentItem
        const top = item.mapToItem(column, 0, 0).y + column.y
        const bottom = top + item.height
        const margin = 16
        if (top - margin < flickable.contentY)
            flickable.contentY = Math.max(0, top - margin)
        else if (bottom + margin > flickable.contentY + flickable.height)
            flickable.contentY = Math.max(0, Math.min(page.contentHeight - flickable.height, bottom + margin - flickable.height))
    }

    Connections {
        target: page.Window.window

        function onActiveFocusItemChanged() {
            page.reveal(page.Window.window.activeFocusItem)
        }
    }

    ColumnLayout {
        id: column

        x: (page.availableWidth - width) / 2
        y: shell.compact ? 14 : 28
        width: Math.min(page.availableWidth - (shell.compact ? 24 : 48), 780)
        spacing: shell.compact ? 8 : 16

        Label {
            objectName: "page-title"
            Layout.fillWidth: true
            text: page.title
            font.pixelSize: 26
            font.weight: Font.DemiBold
            wrapMode: Text.Wrap
        }

        Label {
            Layout.fillWidth: true
            Layout.bottomMargin: 4
            visible: text !== ""
            text: page.intro
            color: theme.textMuted
            wrapMode: Text.WordWrap
        }
    }
}
