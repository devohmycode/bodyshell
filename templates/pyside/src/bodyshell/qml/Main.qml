// The window: the navigation pane on the left, the page on the right, under the system's title bar. A
// ThemedWindow, which dresses Qt Quick's controls with the theme.
// Python gives it three objects: `shell` (name, pages, settings: shell.py), `theme` (colours: theme.py) and
// `tr` (texts: i18n.py). No text is written here: every one is a key of the catalogues, read as tr["key"].

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

import "components"

ThemedWindow {
    id: window

    width: 1040
    height: 700
    minimumWidth: 640
    minimumHeight: 440
    visible: true
    title: shell.name
    font.pixelSize: 14

    Shortcut {
        sequence: "ctrl+b"
        onActivated: shell.navFolded = !shell.navFolded
    }

    function openCommands() {
        search.clear()
        commands.open()
        search.forceActiveFocus()
    }

    Shortcut {
        sequence: "ctrl+k"
        enabled: !commands.visible
        onActivated: window.openCommands()
    }

    Popup {
        id: commands

        parent: Overlay.overlay
        anchors.centerIn: parent
        width: Math.min(440, window.width - 48)
        height: Math.min(340, window.height - 48)
        focus: true
        modal: true

        contentItem: ColumnLayout {
            TextField {
                id: search

                objectName: "command-search"
                Layout.fillWidth: true
                Accessible.name: tr["commands.title"]
                placeholderText: tr["commands.title"]
                Keys.onDownPressed: results.incrementCurrentIndex()
                Keys.onUpPressed: results.decrementCurrentIndex()
                onAccepted: {
                    if (results.currentItem)
                        results.currentItem.clicked()
                }
            }

            ListView {
                id: results

                Layout.fillWidth: true
                Layout.fillHeight: true
                clip: true
                model: shell.pages.filter(page => tr[page.title].toLowerCase().includes(search.text.trim().toLowerCase()))
                onModelChanged: currentIndex = count ? 0 : -1

                delegate: ItemDelegate {
                    required property var modelData

                    width: results.width
                    implicitHeight: 46
                    text: tr[modelData.title]
                    highlighted: ListView.isCurrentItem
                    onClicked: {
                        commands.close()
                        shell.page = modelData.key
                    }
                }
            }
        }
    }

    NumberAnimation {
        id: enterPage

        target: pages
        property: "opacity"
        from: 0.65
        to: 1
        duration: 140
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
            onCurrentIndexChanged: {
                if (window.visible && !shell.reduceMotion)
                    enterPage.restart()
            }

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
