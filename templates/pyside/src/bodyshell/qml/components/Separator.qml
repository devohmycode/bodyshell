// A line between groups (separator), horizontal or vertical (`orientation: Qt.Vertical`): Qt Quick's ToolSeparator
// drawn in the theme's border colour. In a layout, a horizontal one takes the whole width, a vertical one the whole
// height.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

ToolSeparator {
    id: separator

    orientation: Qt.Horizontal
    padding: 0
    topPadding: vertical ? 0 : 4
    bottomPadding: vertical ? 0 : 4
    leftPadding: vertical ? 4 : 0
    rightPadding: vertical ? 4 : 0
    Layout.fillWidth: !vertical
    Layout.fillHeight: vertical

    contentItem: Rectangle {
        implicitWidth: separator.vertical ? 1 : 24
        implicitHeight: separator.vertical ? 24 : 1
        color: theme.border
    }
}
