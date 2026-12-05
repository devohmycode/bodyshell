// A small label or a count (badge): neutral, accent, success, warning or danger. The accent one is filled; the others
// write their colour on a tint of it, and keep a contrast of 4.5:1.

import QtQuick
import QtQuick.Controls

Label {
    id: badge

    // "neutral", "accent", "success", "warning" or "danger".
    property string kind: "neutral"
    readonly property color tone: kind === "accent" ? theme.accent : kind === "success" ? theme.success : kind === "warning" ? theme.warning : kind === "danger" ? theme.danger : theme.textMuted
    readonly property color ground: kind === "accent" ? theme.accent : Qt.tint(theme.surface, Qt.alpha(tone, 0.12))

    leftPadding: 8
    rightPadding: 8
    topPadding: 2
    bottomPadding: 2
    font.pixelSize: 12
    font.weight: Font.DemiBold
    color: kind === "accent" ? theme.accentText : tone

    background: Rectangle {
        radius: height / 2
        color: badge.ground
        border.color: badge.kind === "accent" ? badge.ground : Qt.alpha(badge.tone, 0.45)
    }
}
