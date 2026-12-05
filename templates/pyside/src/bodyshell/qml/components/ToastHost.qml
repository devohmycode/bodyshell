// Notifications that go away by themselves (toast): one ToastHost per window, in the corner over the page.
// `show(kind, text, actionText, onAction)` adds a toast; kind is "info", "success", "warning" or "error", the action
// is optional. The host is a pop-up that never takes the focus and lets the page under it be clicked.

import QtQuick
import QtQuick.Controls

Popup {
    id: host

    property int duration: 5000
    readonly property int count: toasts.count

    property int lastId: 0
    property var handlers: ({})

    function show(kind, text, actionText, onAction) {
        lastId += 1
        if (onAction)
            handlers[lastId] = onAction
        toasts.append({ toastId: lastId, kind: kind, text: text, actionText: actionText ?? "" })
        open()
    }

    function dismiss(toastId) {
        for (let i = 0; i < toasts.count; ++i) {
            if (toasts.get(i).toastId === toastId) {
                toasts.remove(i)
                break
            }
        }
        delete handlers[toastId]
        if (toasts.count === 0)
            close()
    }

    parent: Overlay.overlay
    x: parent ? parent.width - width - 24 : 0
    y: parent ? parent.height - height - 24 : 0
    padding: 0
    modal: false
    focus: false
    closePolicy: Popup.NoAutoClose
    background: null

    contentItem: Column {
        spacing: 8

        Repeater {
            model: ListModel {
                id: toasts
            }

            Toast {
                required property int toastId
                required kind
                required text
                required actionText

                objectName: "toast-" + toastId
                duration: host.duration
                onExpired: host.dismiss(toastId)
                onAction: {
                    const handler = host.handlers[toastId]
                    host.dismiss(toastId)
                    if (handler)
                        handler()
                }
            }
        }
    }
}
