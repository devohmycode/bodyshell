// Something is going on, for how long nobody knows (spinner): Qt Quick's BusyIndicator, named for assistive
// technology by `label`. It turns while `running` and goes away when the task ends; where the system asks for less
// motion (theme.reducedMotion), a still ring fades slowly in and out instead of turning.

import QtQuick
import QtQuick.Controls

Item {
    id: spinner

    property bool running: true
    property string label
    readonly property bool turning: running && !theme.reducedMotion

    implicitWidth: 40
    implicitHeight: 40

    Accessible.role: Accessible.Indicator
    Accessible.name: label
    Accessible.ignored: !running

    BusyIndicator {
        anchors.fill: parent
        running: spinner.turning
        Accessible.ignored: true
    }

    Rectangle {
        anchors.centerIn: parent
        width: Math.min(parent.width, parent.height) - 14
        height: width
        radius: width / 2
        visible: spinner.running && theme.reducedMotion
        color: "transparent"
        border.width: 3
        border.color: theme.accent

        SequentialAnimation on opacity {
            running: spinner.running && theme.reducedMotion
            loops: Animation.Infinite

            NumberAnimation {
                from: 1
                to: 0.35
                duration: 1200
            }

            NumberAnimation {
                from: 0.35
                to: 1
                duration: 1200
            }
        }
    }
}
