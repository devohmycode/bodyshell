// A window that dresses Qt Quick's controls with the theme: they take their colours from the window's palette, on
// every page and in every pop-up. A colour set on the palette goes to its three groups (window active, window
// inactive, control switched off), so the colours of a control that is switched off are set after the others.

import QtQuick
import QtQuick.Controls

ApplicationWindow {
    id: themed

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

    color: theme.background
    Component.onCompleted: dress()

    Connections {
        target: theme

        function onChanged() {
            themed.dress()
        }
    }
}
