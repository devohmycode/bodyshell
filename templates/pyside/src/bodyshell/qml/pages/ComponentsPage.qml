// The Components page (module gallery): the 24 base components of a windowed app (docs/gui-components.md of
// bodyshell), each one live in the colours of the theme, grouped as that list groups them. Qt Quick's own control
// where it has one, the app's QML component (`qml/components/`) where it has none.
// Each card is marked with the component's name for create-bodyshell, which shows it as that component's example.
// Handy while building; a project made without the gallery does not have it.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import Qt.labs.qmlmodels

import "../components"

ScrollPage {
    id: page

    // How many times a button of the first card was pressed.
    property int presses: 0
    // The answer to the confirm dialog: empty, "confirmed" or "cancelled".
    property string answer: ""
    // The answer to the dialog: empty, "saved" or "cancelled"; and the title it keeps.
    property string dialogAnswer: ""
    property string draftTitle: tr["gallery.dialog_title_value"]
    // The last item chosen in the drop-down menu, and whether hidden files are shown.
    property string menuChoice: ""
    property bool showHidden: true
    // The last row of the list opened with Enter or a double click.
    property string opened: ""
    // The last toast's action that was taken.
    property bool undone: false

    title: tr["gallery.title"]
    intro: tr["gallery.intro"]

    Label {
        Layout.fillWidth: true
        Layout.topMargin: 4
        text: tr["gallery.group_acting"]
        font.pixelSize: 18
        font.weight: Font.DemiBold
    }

    // @bodyshell-example button
    Card {
        title: tr["gallery.buttons"]

        Flow {
            Layout.fillWidth: true
            spacing: 8

            AccentButton {
                objectName: "gallery-button-accent"
                text: tr["gallery.button_primary"]
                onClicked: page.presses += 1
            }

            Button {
                objectName: "gallery-button"
                text: tr["gallery.button"]
                onClicked: page.presses += 1
            }

            Button {
                objectName: "gallery-button-flat"
                text: tr["gallery.button_flat"]
                flat: true
                onClicked: page.presses += 1
            }

            DangerButton {
                objectName: "gallery-button-danger"
                text: tr["gallery.button_danger"]
                onClicked: page.presses += 1
            }

            Button {
                text: tr["gallery.button_icon"]
                icon.source: "../icons/components.svg"
                icon.color: palette.buttonText
                onClicked: page.presses += 1
            }

            Button {
                objectName: "gallery-button-icon-only"
                text: tr["gallery.button_icon_only"]
                display: AbstractButton.IconOnly
                icon.source: "../icons/menu.svg"
                icon.color: palette.buttonText
                Accessible.name: text
                onClicked: page.presses += 1

                Tooltip {
                    text: tr["gallery.button_icon_only"]
                }
            }

            Button {
                objectName: "gallery-button-disabled"
                text: tr["gallery.button_disabled"]
                enabled: false
            }
        }

        Label {
            objectName: "gallery-presses"
            text: tr["gallery.presses"].arg(page.presses)
            color: theme.textMuted
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example text-field
    Card {
        title: tr["gallery.fields"]

        FormField {
            objectName: "gallery-name"
            label: tr["gallery.name"]
            hint: tr["gallery.name_hint"]

            TextField {
                id: field

                objectName: "gallery-field"
                Layout.fillWidth: true
                placeholderText: tr["gallery.field_placeholder"]
            }
        }

        Label {
            objectName: "gallery-echo"
            Layout.fillWidth: true
            text: field.text === "" ? tr["gallery.field_empty"] : tr["gallery.field_echo"].arg(field.text)
            color: theme.textMuted
            elide: Text.ElideRight
        }

        FormField {
            objectName: "gallery-email"
            label: tr["gallery.email"]
            hint: tr["gallery.email_hint"]
            error: email.text !== "" && email.text.indexOf("@") < 0 ? tr["gallery.email_error"] : ""

            TextField {
                id: email

                objectName: "gallery-email-field"
                Layout.fillWidth: true
                placeholderText: tr["gallery.email_placeholder"]
            }
        }

        FormField {
            label: tr["gallery.password"]

            TextField {
                Layout.fillWidth: true
                echoMode: TextInput.Password
            }
        }

        FormField {
            label: tr["gallery.field_disabled"]
            hint: tr["gallery.field_disabled_hint"]

            TextField {
                objectName: "gallery-field-disabled"
                Layout.fillWidth: true
                enabled: false
                text: tr["gallery.field_disabled_value"]
            }
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example textarea
    Card {
        title: tr["gallery.area"]

        FormField {
            objectName: "gallery-notes"
            label: tr["gallery.notes"]
            hint: tr["gallery.notes_hint"]
            control: notes.area

            GrowingTextArea {
                id: notes

                objectName: "gallery-area-box"
                Layout.fillWidth: true
                area.objectName: "gallery-area"
                placeholderText: tr["gallery.area_placeholder"]
                minimumLines: 2
                maximumLines: 5
            }
        }
    }
    // @bodyshell-example-end

    Label {
        Layout.fillWidth: true
        Layout.topMargin: 12
        text: tr["gallery.group_choosing"]
        font.pixelSize: 18
        font.weight: Font.DemiBold
    }

    // @bodyshell-example checkbox
    Card {
        title: tr["gallery.checkboxes"]

        CheckBox {
            objectName: "gallery-check"
            text: tr["gallery.check"]
        }

        CheckBox {
            objectName: "gallery-check-mixed"
            text: tr["gallery.check_partial"]
            tristate: true
            checkState: Qt.PartiallyChecked
        }

        CheckBox {
            text: tr["gallery.check_disabled"]
            checked: true
            enabled: false
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example switch
    Card {
        title: tr["gallery.switches"]

        Switch {
            objectName: "gallery-switch"
            text: tr["gallery.switch"]
        }

        Switch {
            text: tr["gallery.switch_disabled"]
            checked: true
            enabled: false
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example radio-group
    Card {
        title: tr["gallery.radios"]

        RadioGroup {
            objectName: "gallery-radio"
            label: tr["gallery.delivery"]
            model: [tr["gallery.radio_one"], tr["gallery.radio_two"], tr["gallery.radio_three"]]
            currentIndex: 0
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example select
    Card {
        title: tr["gallery.select"]

        FormField {
            label: tr["gallery.fruit"]

            ComboBox {
                objectName: "gallery-combo"
                implicitWidth: 220
                model: [tr["gallery.combo_apple"], tr["gallery.combo_pear"], tr["gallery.combo_plum"], tr["gallery.combo_peach"]]
            }
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example slider
    Card {
        title: tr["gallery.ranges"]

        FormField {
            label: tr["gallery.volume"]
            hint: tr["gallery.volume_hint"]

            RowLayout {
                Layout.fillWidth: true
                spacing: 12

                Slider {
                    id: slider

                    objectName: "gallery-slider"
                    Layout.fillWidth: true
                    from: 0
                    to: 100
                    stepSize: 5
                    value: 40
                    Accessible.name: tr["gallery.volume"]
                }

                Label {
                    objectName: "gallery-percent"
                    Layout.preferredWidth: 48
                    text: tr["gallery.percent"].arg(Math.round(slider.value))
                    horizontalAlignment: Text.AlignRight
                }
            }
        }

        FormField {
            label: tr["gallery.copies"]

            SpinBox {
                objectName: "gallery-spin"
                from: 0
                to: 10
                value: 3
                editable: true
            }
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example tabs
    Card {
        title: tr["gallery.tabs"]

        TabBar {
            id: tabs

            objectName: "gallery-tabs"
            Layout.fillWidth: true

            TabButton {
                objectName: "gallery-tab-one"
                text: tr["gallery.tab_one"]
            }

            TabButton {
                objectName: "gallery-tab-two"
                text: tr["gallery.tab_two"]
            }

            TabButton {
                objectName: "gallery-tab-three"
                text: tr["gallery.tab_three"]
            }
        }

        StackLayout {
            Layout.fillWidth: true
            currentIndex: tabs.currentIndex

            Label {
                text: tr["gallery.tab_one_body"]
                wrapMode: Text.WordWrap
            }

            Label {
                text: tr["gallery.tab_two_body"]
                wrapMode: Text.WordWrap
            }

            Label {
                text: tr["gallery.tab_three_body"]
                wrapMode: Text.WordWrap
            }
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example list
    Card {
        title: tr["gallery.list"]

        ListBox {
            id: list

            objectName: "gallery-list"
            Layout.fillWidth: true
            Layout.preferredHeight: 6 * rowHeight + 2
            label: tr["gallery.list"]
            multiple: true
            selection: [0]
            model: [tr["gallery.colour_1"], tr["gallery.colour_2"], tr["gallery.colour_3"], tr["gallery.colour_4"], tr["gallery.colour_5"], tr["gallery.colour_6"], tr["gallery.colour_7"], tr["gallery.colour_8"]]
            onActivated: index => page.opened = model[index]
        }

        Label {
            objectName: "gallery-picked"
            Layout.fillWidth: true
            text: tr["gallery.list_picked"].arg(list.selection.map(row => list.model[row]).join(", "))
            color: theme.textMuted
            elide: Text.ElideRight
        }

        Label {
            objectName: "gallery-opened"
            Layout.fillWidth: true
            text: page.opened === "" ? tr["gallery.list_hint"] : tr["gallery.list_opened"].arg(page.opened)
            color: theme.textMuted
            elide: Text.ElideRight
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example table
    Card {
        title: tr["gallery.table"]

        DataTable {
            id: table

            objectName: "gallery-table"
            Layout.fillWidth: true
            label: tr["gallery.table"]
            titles: [tr["gallery.table_name"], tr["gallery.table_kind"], tr["gallery.table_size"]]
            widths: [0.45, 0.33, 0.22]
            ascendingText: tr["gallery.sorted_up"]
            descendingText: tr["gallery.sorted_down"]
            visibleRows: 5

            model: TableModel {
                TableModelColumn {
                    display: "name"
                }

                TableModelColumn {
                    display: "kind"
                }

                TableModelColumn {
                    display: "size"
                }

                rows: [
                    { "name": "notes.txt", "kind": tr["gallery.kind_text"], "size": 12 },
                    { "name": "budget.ods", "kind": tr["gallery.kind_sheet"], "size": 88 },
                    { "name": "report.pdf", "kind": tr["gallery.kind_document"], "size": 420 },
                    { "name": "photo.jpg", "kind": tr["gallery.kind_picture"], "size": 2300 },
                    { "name": "archive.zip", "kind": tr["gallery.kind_archive"], "size": 9100 },
                    { "name": "cover.png", "kind": tr["gallery.kind_picture"], "size": 640 },
                    { "name": "letter.odt", "kind": tr["gallery.kind_document"], "size": 36 },
                    { "name": "todo.txt", "kind": tr["gallery.kind_text"], "size": 2 }
                ]
            }
        }

        Label {
            objectName: "gallery-table-picked"
            Layout.fillWidth: true
            text: table.currentRow < 0 ? tr["gallery.table_none"] : tr["gallery.table_picked"].arg(table.model.getRow(table.currentRow).name)
            color: theme.textMuted
            elide: Text.ElideRight
        }
    }
    // @bodyshell-example-end

    Label {
        Layout.fillWidth: true
        Layout.topMargin: 12
        text: tr["gallery.group_top"]
        font.pixelSize: 18
        font.weight: Font.DemiBold
    }

    // @bodyshell-example dialog
    Card {
        title: tr["gallery.dialog"]

        RowLayout {
            Layout.fillWidth: true
            spacing: 12

            Button {
                objectName: "gallery-modal-open"
                text: tr["gallery.modal_open"]
                onClicked: modal.open()
            }

            Label {
                objectName: "gallery-modal-answer"
                Layout.fillWidth: true
                text: page.dialogAnswer === "" ? tr["gallery.modal_none"] : tr["gallery.modal_title_now"].arg(page.draftTitle)
                color: theme.textMuted
                elide: Text.ElideRight
            }
        }

        ModalDialog {
            id: modal

            objectName: "gallery-modal"
            title: tr["gallery.modal_title"]
            onAboutToShow: titleField.text = page.draftTitle
            onAccepted: {
                page.draftTitle = titleField.text
                page.dialogAnswer = "saved"
            }
            onRejected: page.dialogAnswer = "cancelled"

            FormField {
                label: tr["gallery.modal_field"]

                TextField {
                    id: titleField

                    objectName: "gallery-modal-field"
                    Layout.fillWidth: true
                    focus: true
                    onAccepted: modal.accept()
                }
            }

            actions: [
                Button {
                    objectName: "gallery-modal-cancel"
                    text: tr["gallery.modal_cancel"]
                    DialogButtonBox.buttonRole: DialogButtonBox.RejectRole
                },
                AccentButton {
                    objectName: "gallery-modal-save"
                    text: tr["gallery.modal_save"]
                    DialogButtonBox.buttonRole: DialogButtonBox.AcceptRole
                }
            ]
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example confirm-dialog
    Card {
        title: tr["gallery.confirm"]

        RowLayout {
            Layout.fillWidth: true
            spacing: 12

            Button {
                objectName: "gallery-dialog-open"
                text: tr["gallery.dialog_open"]
                onClicked: confirm.open()
            }

            Label {
                objectName: "gallery-answer"
                Layout.fillWidth: true
                text: page.answer === "confirmed" ? tr["gallery.dialog_confirmed"] : page.answer === "cancelled" ? tr["gallery.dialog_cancelled"] : tr["gallery.dialog_none"]
                color: theme.textMuted
                elide: Text.ElideRight
            }
        }

        ConfirmDialog {
            id: confirm

            objectName: "gallery-dialog"
            title: tr["gallery.dialog_title"]
            message: tr["gallery.dialog_message"]
            confirmText: tr["gallery.dialog_confirm"]
            cancelText: tr["gallery.dialog_cancel"]
            onAccepted: page.answer = "confirmed"
            onRejected: page.answer = "cancelled"
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example dropdown-menu
    Card {
        title: tr["gallery.menu"]

        RowLayout {
            Layout.fillWidth: true
            spacing: 12

            DropdownMenu {
                id: dropdown

                objectName: "gallery-menu"
                text: tr["gallery.menu_open"]
                menu.objectName: "gallery-menu-popup"

                Action {
                    objectName: "gallery-menu-rename"
                    text: tr["gallery.menu_rename"]
                    shortcut: "ctrl+e"
                    onTriggered: page.menuChoice = text
                }

                Action {
                    text: tr["gallery.menu_duplicate"]
                    shortcut: "ctrl+d"
                    onTriggered: page.menuChoice = text
                }

                MenuSeparator {}

                Action {
                    objectName: "gallery-menu-hidden"
                    text: tr["gallery.menu_hidden"]
                    checkable: true
                    checked: page.showHidden
                    onTriggered: page.showHidden = checked
                }

                MenuSeparator {}

                Action {
                    text: tr["gallery.menu_delete"]
                    shortcut: "ctrl+del"
                    enabled: false
                }
            }

            Label {
                objectName: "gallery-menu-chosen"
                Layout.fillWidth: true
                text: page.menuChoice === "" ? tr["gallery.menu_none"] : tr["gallery.menu_chosen"].arg(page.menuChoice)
                color: theme.textMuted
                elide: Text.ElideRight
            }
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example tooltip
    Card {
        title: tr["gallery.tooltip"]

        Button {
            objectName: "gallery-tooltip-target"
            text: tr["gallery.tooltip_target"]

            Tooltip {
                objectName: "gallery-tooltip"
                text: tr["gallery.tooltip_text"]
            }
        }
    }
    // @bodyshell-example-end

    Label {
        Layout.fillWidth: true
        Layout.topMargin: 12
        text: tr["gallery.group_telling"]
        font.pixelSize: 18
        font.weight: Font.DemiBold
    }

    // @bodyshell-example progress-bar
    Card {
        title: tr["gallery.progress"]

        RowLayout {
            Layout.fillWidth: true
            spacing: 12

            ProgressBar {
                objectName: "gallery-progress"
                Layout.fillWidth: true
                from: 0
                to: 100
                value: slider.value
                Accessible.name: tr["gallery.progress"]
            }

            Label {
                Layout.preferredWidth: 48
                text: tr["gallery.percent"].arg(Math.round(slider.value))
                horizontalAlignment: Text.AlignRight
            }
        }

        ProgressBar {
            objectName: "gallery-progress-unknown"
            Layout.fillWidth: true
            indeterminate: true
            Accessible.name: tr["gallery.progress_unknown"]
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example spinner
    Card {
        title: tr["gallery.spinner"]

        RowLayout {
            Layout.fillWidth: true
            spacing: 12

            Button {
                objectName: "gallery-task"
                text: tr["gallery.task_start"]
                enabled: !task.running
                onClicked: task.start()
            }

            Spinner {
                objectName: "gallery-spinner"
                running: task.running
                label: tr["gallery.busy"]
            }

            Label {
                objectName: "gallery-task-state"
                Layout.fillWidth: true
                text: task.running ? tr["gallery.busy"] : tr["gallery.task_done"]
                color: theme.textMuted
            }
        }

        Timer {
            id: task

            interval: 1500
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example toast
    Card {
        title: tr["gallery.toast"]

        Flow {
            Layout.fillWidth: true
            spacing: 8

            Button {
                objectName: "gallery-toast-info"
                text: tr["gallery.kind_info"]
                onClicked: toasts.show("info", tr["gallery.toast_info"])
            }

            Button {
                objectName: "gallery-toast-success"
                text: tr["gallery.kind_success"]
                onClicked: toasts.show("success", tr["gallery.toast_success"], tr["gallery.toast_undo"], () => page.undone = true)
            }

            Button {
                text: tr["gallery.kind_warning"]
                onClicked: toasts.show("warning", tr["gallery.toast_warning"])
            }

            Button {
                text: tr["gallery.kind_error"]
                onClicked: toasts.show("error", tr["gallery.toast_error"])
            }
        }

        Label {
            objectName: "gallery-undone"
            text: page.undone ? tr["gallery.toast_undone"] : tr["gallery.toast_hint"]
            color: theme.textMuted
        }

        ToastHost {
            id: toasts

            objectName: "gallery-toasts"
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example alert
    Card {
        title: tr["gallery.alert"]

        Alert {
            objectName: "gallery-alert-info"
            kind: "info"
            title: tr["gallery.alert_info_title"]
            text: tr["gallery.alert_info_text"]
        }

        Alert {
            kind: "success"
            title: tr["gallery.alert_success_title"]
            text: tr["gallery.alert_success_text"]
        }

        Alert {
            kind: "warning"
            title: tr["gallery.alert_warning_title"]
            text: tr["gallery.alert_warning_text"]
        }

        Alert {
            objectName: "gallery-alert-error"
            kind: "error"
            title: tr["gallery.alert_error_title"]
            text: tr["gallery.alert_error_text"]
            actionText: tr["gallery.alert_retry"]
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example badge
    Card {
        title: tr["gallery.badge"]

        Flow {
            Layout.fillWidth: true
            spacing: 8

            Badge {
                objectName: "gallery-badge-neutral"
                text: tr["gallery.badge_neutral"]
            }

            Badge {
                objectName: "gallery-badge-accent"
                kind: "accent"
                text: tr["gallery.badge_count"].arg(3)
            }

            Badge {
                objectName: "gallery-badge-success"
                kind: "success"
                text: tr["gallery.badge_success"]
            }

            Badge {
                objectName: "gallery-badge-warning"
                kind: "warning"
                text: tr["gallery.badge_warning"]
            }

            Badge {
                objectName: "gallery-badge-danger"
                kind: "danger"
                text: tr["gallery.badge_danger"]
            }
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example empty-state
    Card {
        title: tr["gallery.empty"]

        EmptyState {
            objectName: "gallery-empty"
            Layout.topMargin: 8
            Layout.bottomMargin: 8
            title: tr["gallery.empty_title"]
            text: tr["gallery.empty_text"]
            actionText: tr["gallery.empty_action"]
        }
    }
    // @bodyshell-example-end

    Label {
        Layout.fillWidth: true
        Layout.topMargin: 12
        text: tr["gallery.group_arranging"]
        font.pixelSize: 18
        font.weight: Font.DemiBold
    }

    // @bodyshell-example card
    Card {
        objectName: "gallery-card"
        title: tr["gallery.card"]

        Label {
            Layout.fillWidth: true
            text: tr["gallery.card_body"]
            wrapMode: Text.WordWrap
        }

        actions: [
            Button {
                text: tr["gallery.card_later"]
            },
            AccentButton {
                text: tr["gallery.card_open"]
            }
        ]
    }
    // @bodyshell-example-end

    // @bodyshell-example separator
    Card {
        title: tr["gallery.separator"]

        Label {
            text: tr["gallery.separator_above"]
        }

        Separator {
            objectName: "gallery-separator"
        }

        RowLayout {
            Layout.preferredHeight: 24
            spacing: 12

            Label {
                text: tr["gallery.separator_one"]
            }

            Separator {
                objectName: "gallery-separator-vertical"
                orientation: Qt.Vertical
            }

            Label {
                text: tr["gallery.separator_two"]
            }

            Separator {
                orientation: Qt.Vertical
            }

            Label {
                text: tr["gallery.separator_three"]
            }
        }
    }
    // @bodyshell-example-end

    // @bodyshell-example collapsible
    Card {
        title: tr["gallery.collapsible"]

        Collapsible {
            objectName: "gallery-collapsible"
            title: tr["gallery.collapsible_title"]

            Label {
                objectName: "gallery-collapsible-body"
                Layout.fillWidth: true
                text: tr["gallery.collapsible_body"]
                color: theme.textMuted
                wrapMode: Text.WordWrap
            }
        }
    }
    // @bodyshell-example-end
}
