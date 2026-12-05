// The window: the navigation pane on the left, the page on the right, under the system's title bar.
// Python gives it three objects: `shell` (name, pages, settings: shell.py), `theme` (colours: theme.py) and
// `tr` (texts: i18n.py). No text is written here: every one is a key of the catalogues, read as tr["key"].

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

import "components"

ApplicationWindow {
    id: window

    width: 1040
    height: 700
    minimumWidth: 640
    minimumHeight: 440
    visible: true
    title: shell.name
    color: theme.background
    font.pixelSize: 14

    // Dresses Qt Quick's controls: they take their colours from the window's palette, on every page and in every
    // pop-up. A colour set on the palette goes to its three groups (window active, window inactive, control
    // switched off), so the colours of a control that is switched off are set after the others.
    function dress() {
        palette.window = theme.background
        palette.windowText = theme.text
        palette.base = theme.surface
        palette.alternateBase = theme.background
        palette.text = theme.text
        palette.button = theme.control
        palette.buttonText = theme.text
        palette.brightText = theme.text
        palette.highlight = theme.accent
        palette.highlightedText = theme.accentText
        palette.accent = theme.accent
        palette.link = theme.accent
        palette.placeholderText = theme.textMuted
        palette.toolTipBase = theme.surface
        palette.toolTipText = theme.text
        palette.light = theme.surface
        palette.midlight = theme.border
        palette.mid = theme.shade
        palette.dark = theme.textMuted
        palette.shadow = theme.dark ? Qt.rgba(0, 0, 0, 1) : theme.textMuted

        palette.disabled.windowText = theme.textDisabled
        palette.disabled.text = theme.textDisabled
        palette.disabled.buttonText = theme.textDisabled
        palette.disabled.brightText = theme.textDisabled
        palette.disabled.placeholderText = theme.textDisabled
        palette.disabled.highlight = theme.shade
        palette.disabled.highlightedText = theme.surface
    }

    Component.onCompleted: dress()

    Connections {
        target: theme

        function onChanged() {
            window.dress()
        }
    }

    Shortcut {
        sequence: "ctrl+b"
        onActivated: shell.navFolded = !shell.navFolded
    }

    RowLayout {
        anchors.fill: parent
        spacing: 0

        NavigationPane {
            Layout.fillHeight: true
        }

        // Every page is loaded once and keeps its state; only the current one shows.
        StackLayout {
            id: pages

            Layout.fillWidth: true
            Layout.fillHeight: true
            currentIndex: shell.pageIndex

            // The pages are made as children of the layout, not by a Repeater: a dialog of a page then belongs to
            // the window, which is how Qt gives it the window's palette each time the theme changes.
            Component {
                id: pageLoader

                Loader {
                    required property var page

                    objectName: "page-" + page.key
                    source: page.source
                }
            }

            Component.onCompleted: {
                for (const page of shell.pages)
                    pageLoader.createObject(pages, {
                        "page": page
                    })
            }
        }
    }
}
