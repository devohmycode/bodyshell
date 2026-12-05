// A menu opened from a button (dropdown-menu): Qt Quick's Button and Menu. The menu's items are Actions, with
// MenuSeparators between them: an item shows its shortcut (`shortcut: "ctrl+d"`), a checkable one its tick, a disabled
// one is greyed. A click, Enter or Space opens the menu; the arrows move, Enter chooses, Escape closes it, and the
// focus goes back to the button.

import QtQuick
import QtQuick.Controls
import QtQuick.Controls.impl
import QtQuick.Layouts

Button {
    id: opener

    default property alias items: menu.contentData
    property alias menu: menu

    Accessible.role: Accessible.ButtonMenu

    function open() {
        menu.open()
        menu.currentIndex = 0
    }

    onClicked: open()

    contentItem: RowLayout {
        spacing: 6

        Label {
            Layout.fillWidth: true
            text: opener.text
            color: opener.palette.buttonText
            elide: Text.ElideRight
        }

        IconImage {
            source: "../icons/chevron.svg"
            sourceSize: Qt.size(14, 14)
            rotation: 90
            color: opener.palette.buttonText
        }
    }

    Menu {
        id: menu

        y: opener.height + 2

        delegate: MenuItem {
            id: item

            contentItem: RowLayout {
                spacing: 24

                Label {
                    Layout.fillWidth: true
                    leftPadding: item.checkable && item.indicator ? item.indicator.width + item.spacing : 0
                    text: item.text
                    color: !item.enabled ? theme.textDisabled : item.highlighted ? theme.accentText : theme.text
                    elide: Text.ElideRight
                }

                Label {
                    objectName: "menu-shortcut"
                    visible: text !== ""
                    text: keys.nativeText
                    color: !item.enabled ? theme.textDisabled : item.highlighted ? theme.accentText : theme.textMuted
                }

                // Only to write the shortcut the way the system does ("Ctrl+D"); the Action runs it.
                Shortcut {
                    id: keys

                    enabled: false
                    sequences: item.action && item.action.shortcut ? [item.action.shortcut] : []
                }
            }
        }
    }
}
