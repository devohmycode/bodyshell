// A button in the danger colour, for an action that destroys or cannot be undone (the confirm dialog's answer).

import QtQuick
import QtQuick.Controls

Button {
    palette.button: theme.danger
    palette.buttonText: theme.dangerText
    palette.brightText: theme.dangerText
}
