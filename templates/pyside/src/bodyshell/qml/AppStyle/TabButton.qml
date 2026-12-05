// The app's tab: Fusion's own, with one tab stop for the whole row. Tab reaches the selected tab only; the arrows
// move between the tabs, as Fusion's tab bar already does.

import QtQuick
import QtQuick.Controls.Fusion as Fusion

Fusion.TabButton {
    focusPolicy: checked ? Qt.StrongFocus : Qt.ClickFocus
}
