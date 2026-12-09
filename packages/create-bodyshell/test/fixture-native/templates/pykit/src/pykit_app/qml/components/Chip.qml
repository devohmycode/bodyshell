// A chip that can be removed.

import QtQuick.Controls

Button {
    property string label
    Accessible.name: tr["chip.remove"].arg(label)
}
