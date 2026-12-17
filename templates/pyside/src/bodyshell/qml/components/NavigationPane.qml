// The navigation pane: the button that folds it, the app's mark and name, then a row for each page.
// Folded, it keeps the icons, and a row names its page in a tooltip. Ctrl+B folds it too (Main.qml).

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

Rectangle {
    id: pane

    readonly property bool folded: shell.navFolded

    objectName: "nav-pane"
    implicitWidth: folded ? 56 : 232
    color: theme.pane

    Behavior on implicitWidth {
        enabled: !shell.reduceMotion
        NumberAnimation {
            duration: 120
            easing.type: Easing.OutCubic
        }
    }

    // The line between the pane and the page.
    Rectangle {
        anchors.right: parent.right
        width: 1
        height: parent.height
        color: theme.border
    }

    ColumnLayout {
        anchors.fill: parent
        anchors.margins: 8
        spacing: 4

        RowLayout {
            Layout.fillWidth: true
            Layout.bottomMargin: 8
            spacing: 8

            ToolButton {
                id: fold

                objectName: "nav-fold"
                implicitWidth: 40
                implicitHeight: 40
                icon.source: "../icons/menu.svg"
                icon.color: theme.text
                icon.width: 20
                icon.height: 20
                Accessible.name: pane.folded ? tr["nav.unfold"] : tr["nav.fold"]
                ToolTip.visible: hovered
                ToolTip.delay: 600
                ToolTip.text: pane.folded ? tr["nav.unfold"] : tr["nav.fold"]
                onClicked: shell.navFolded = !shell.navFolded
                Keys.onReturnPressed: clicked()
                Keys.onEnterPressed: clicked()
            }

            Image {
                Layout.preferredWidth: 24
                Layout.preferredHeight: 24
                visible: !pane.folded
                source: "../icons/app.png"
                sourceSize: Qt.size(48, 48)
                smooth: true
            }

            Label {
                objectName: "nav-name"
                Layout.fillWidth: true
                visible: !pane.folded
                text: shell.name
                font.weight: Font.DemiBold
                elide: Text.ElideRight
            }
        }

        Repeater {
            model: shell.pages

            NavItem {
                required property var modelData

                Layout.fillWidth: true
                page: modelData
                folded: pane.folded
            }
        }

        Item {
            Layout.fillHeight: true
        }

        ToolButton {
            objectName: "commands"
            implicitHeight: 44
            Layout.fillWidth: true
            text: pane.folded ? "⌘" : tr["commands.title"]
            Accessible.name: tr["commands.title"]
            ToolTip.visible: hovered
            ToolTip.text: tr["commands.title"]
            onClicked: pane.Window.window.openCommands()
        }
    }
}
