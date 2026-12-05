// A short text about a control (tooltip): Qt Quick's ToolTip, declared inside the control (`Tooltip { text: … }`).
// It shows after a short delay when the pointer rests on the control or the keyboard brings the focus to it; Escape
// hides it until the pointer and the focus have left the control.

import QtQuick
import QtQuick.Controls

ToolTip {
    id: tip

    readonly property Item target: parent
    readonly property bool wanted: target !== null && target.enabled && (pointer.hovered || target.visualFocus === true)
    property bool dismissed: false

    delay: 600
    visible: wanted && !dismissed

    onWantedChanged: if (!wanted) dismissed = false

    // The pointer over the control, whether the control itself follows hovering or not.
    HoverHandler {
        id: pointer

        parent: tip.target
    }

    Shortcut {
        sequence: "escape"
        enabled: tip.visible
        onActivated: tip.dismissed = true
    }
}
