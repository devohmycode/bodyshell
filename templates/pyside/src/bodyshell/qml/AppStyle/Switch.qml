// The app's switch: Fusion's own, which also tells assistive technology its state in words ("On", "Off").

import QtQuick
import QtQuick.Controls.Fusion as Fusion

Fusion.Switch {
    Accessible.description: checked ? tr["control.on"] : tr["control.off"]
}
