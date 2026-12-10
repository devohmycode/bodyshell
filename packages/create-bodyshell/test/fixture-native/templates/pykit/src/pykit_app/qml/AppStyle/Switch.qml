// The app's switch.

import QtQuick.Controls.Fusion as Fusion

Fusion.Switch {
    Accessible.description: checked ? tr["control.on"] : tr["control.off"]
}
