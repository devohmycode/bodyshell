// The app's slider: Fusion's own, which the arrows move by one step, and Page Up, Page Down, Home and End too.
// Page Up and Page Down move a tenth of the range (whole steps), Home and End go to its ends.

import QtQuick
import QtQuick.Controls.Fusion as Fusion

Fusion.Slider {
    id: control

    readonly property real pageStep: {
        const tenth = Math.abs(to - from) / 10
        return stepSize > 0 ? Math.max(1, Math.round(tenth / stepSize)) * stepSize : tenth
    }

    // Moves the value step by step, as the arrows do: a binding on `value` stays, and `moved` tells the move.
    function moveTo(target) {
        const before = value
        const goal = Math.max(Math.min(from, to), Math.min(Math.max(from, to), target))
        const steps = Math.ceil(Math.abs(to - from) / (stepSize > 0 ? stepSize : 0.1))
        for (let step = 0; step < steps && Math.abs(goal - value) > 1e-9; ++step) {
            const last = value
            if (goal > value)
                increase()
            else
                decrease()
            if (value === last || (goal > before ? value >= goal : value <= goal))
                break
        }
        if (value !== before)
            moved()
    }

    Keys.onPressed: event => {
        const up = to >= from ? 1 : -1
        if (event.key === Qt.Key_PageUp)
            moveTo(value + up * pageStep)
        else if (event.key === Qt.Key_PageDown)
            moveTo(value - up * pageStep)
        else if (event.key === Qt.Key_Home)
            moveTo(from)
        else if (event.key === Qt.Key_End)
            moveTo(to)
        else
            return
        event.accepted = true
    }
}
