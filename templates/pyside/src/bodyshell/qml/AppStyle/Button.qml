// The app's button: Fusion's own, with room around its text, and pressed by Enter as it is by Space.
// A file of this folder replaces the Fusion control of the same name everywhere in the app (list it in qmldir).

import QtQuick
import QtQuick.Controls.Fusion as Fusion

Fusion.Button {
    leftPadding: 12
    rightPadding: 12

    Keys.onReturnPressed: click()
    Keys.onEnterPressed: click()
}
