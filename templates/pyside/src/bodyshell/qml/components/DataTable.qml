// Rows and columns under a header (table): Qt Quick's TableView under a HorizontalHeaderView, in a frame.
// The header stays in sight while the rows scroll. A click on a column's header, or Enter or Space on it, sorts the
// rows by that column, and a second time the other way. A click or the arrows select a row; Page Up, Page Down, Home
// and End move further. `model` is a TableModel (Qt.labs.qmlmodels) whose columns each show one key of the rows,
// `titles` names the columns, `widths` gives their shares of the width.

import QtQuick
import QtQuick.Controls
import QtQuick.Layouts
import QtQml.Models

Frame {
    id: table

    property alias model: view.model
    property var titles: []
    property var widths: []
    property int sortColumn: -1
    property int sortOrder: Qt.AscendingOrder
    // How assistive technology hears a sorted column ("sorted up", "sorted down"), and the table's name.
    property string ascendingText
    property string descendingText
    property string label
    property int rowHeight: 34
    property int visibleRows: 6
    property alias view: view
    property alias header: header
    readonly property int currentRow: view.currentRow

    padding: 1
    implicitHeight: header.implicitHeight + visibleRows * rowHeight + topPadding + bottomPadding

    background: Rectangle {
        radius: 6
        color: theme.surface
        border.color: view.activeFocus ? theme.accent : theme.border
    }

    function compare(first, second) {
        if (typeof first === "number" && typeof second === "number")
            return first - second
        return String(first).localeCompare(String(second))
    }

    // Sorts the rows by a column, the other way when it is sorted already; the selected row stays selected. From the
    // keys (`keys`), the column's header keeps the focus: new rows make the header's cells again, and the cell that
    // had the focus is gone.
    function sortBy(column, keys) {
        const order = column === sortColumn && sortOrder === Qt.AscendingOrder ? Qt.DescendingOrder : Qt.AscendingOrder
        const key = model.columns[column].display
        const selected = view.currentRow >= 0 ? JSON.stringify(model.getRow(view.currentRow)) : ""
        const rows = model.rows.slice()
        rows.sort((first, second) => order === Qt.AscendingOrder ? compare(first[key], second[key]) : compare(second[key], first[key]))
        sortColumn = column
        sortOrder = order
        model.rows = rows
        const row = rows.findIndex(entry => JSON.stringify(entry) === selected)
        if (row >= 0)
            selectRow(row)
        if (keys)
            Qt.callLater(focusHeader, column)
    }

    // Gives the focus to a column's header, once the header has made its cells.
    function focusHeader(column) {
        header.forceLayout()
        const cell = header.itemAtCell(Qt.point(column, 0))
        if (cell)
            cell.forceActiveFocus(Qt.TabFocusReason)
    }

    function selectRow(row) {
        const index = model.index(Math.max(0, Math.min(view.rows - 1, row)), 0)
        selection.setCurrentIndex(index, ItemSelectionModel.ClearAndSelect | ItemSelectionModel.Rows)
        view.positionViewAtRow(index.row, TableView.Contain)
    }

    ColumnLayout {
        anchors.fill: parent
        spacing: 0

        HorizontalHeaderView {
            id: header

            objectName: table.objectName + "-columns"
            Layout.fillWidth: true
            syncView: view
            clip: true

            // A column's header: a tab stop of its own, which Enter or Space sorts by, as a click does. Its bindings
            // read `table?.`: they may run once more while the table is taken down.
            delegate: Rectangle {
                id: heading

                required property int column
                readonly property bool sorted: table?.sortColumn === column
                readonly property string title: table?.titles?.[column] ?? ""

                objectName: (table?.objectName ?? "") + "-header-" + column
                implicitWidth: caption.implicitWidth
                implicitHeight: table?.rowHeight ?? 34
                activeFocusOnTab: true
                color: tap.pressed || hover.hovered ? theme.background : theme.surface
                border.width: activeFocus ? 1 : 0
                border.color: theme.accent

                Accessible.role: Accessible.ColumnHeader
                Accessible.name: title
                Accessible.description: sorted ? (table?.sortOrder === Qt.AscendingOrder ? table?.ascendingText : table?.descendingText) ?? "" : ""
                Accessible.onPressAction: table.sortBy(column, true)

                Keys.onPressed: event => {
                    if (event.key === Qt.Key_Space || event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
                        table.sortBy(column, true)
                        event.accepted = true
                    }
                }

                Label {
                    id: caption

                    anchors.fill: parent
                    leftPadding: 10
                    rightPadding: 10
                    verticalAlignment: Text.AlignVCenter
                    text: heading.title + (heading.sorted ? (table?.sortOrder === Qt.AscendingOrder ? "  ▲" : "  ▼") : "")
                    font.weight: Font.DemiBold
                    elide: Text.ElideRight
                }

                Rectangle {
                    anchors.bottom: parent.bottom
                    width: parent.width
                    height: 1
                    color: theme.border
                }

                HoverHandler {
                    id: hover
                }

                TapHandler {
                    id: tap

                    onTapped: table.sortBy(heading.column)
                }
            }
        }

        TableView {
            id: view

            objectName: table.objectName + "-view"
            Layout.fillWidth: true
            Layout.fillHeight: true
            clip: true
            focus: true
            activeFocusOnTab: true
            boundsBehavior: Flickable.StopAtBounds
            keyNavigationEnabled: true
            pointerNavigationEnabled: true
            selectionBehavior: TableView.SelectRows
            selectionMode: TableView.SingleSelection
            selectionModel: ItemSelectionModel {
                id: selection

                model: view.model
            }
            columnWidthProvider: column => {
                const share = table.widths[column] ?? 1 / Math.max(1, view.columns)
                return Math.max(60, Math.floor(view.width * share))
            }
            // The columns take their shares of the new width; later, not at once, as the view may be laying itself out.
            onWidthChanged: Qt.callLater(forceLayout)

            Accessible.role: Accessible.Table
            Accessible.name: table.label

            ScrollBar.vertical: ScrollBar {}

            Keys.onPressed: event => {
                const page = Math.max(1, Math.floor(view.height / table.rowHeight) - 1)
                const moves = {
                    [Qt.Key_PageUp]: view.currentRow - page,
                    [Qt.Key_PageDown]: view.currentRow + page,
                    [Qt.Key_Home]: 0,
                    [Qt.Key_End]: view.rows - 1
                }
                if (moves[event.key] === undefined)
                    return
                table.selectRow(moves[event.key])
                event.accepted = true
            }

            // The selection follows the current row, moved by the arrows or by a click.
            Connections {
                target: selection

                function onCurrentChanged(current) {
                    if (current.valid)
                        selection.select(current, ItemSelectionModel.ClearAndSelect | ItemSelectionModel.Rows)
                }
            }

            delegate: Rectangle {
                id: cell

                required property bool selected
                required property var display

                implicitHeight: table.rowHeight
                color: selected ? theme.accent : theme.surface

                Accessible.role: Accessible.Cell
                Accessible.name: label.text
                Accessible.selected: selected

                Label {
                    id: label

                    anchors.fill: parent
                    leftPadding: 10
                    rightPadding: 10
                    verticalAlignment: Text.AlignVCenter
                    text: cell.display
                    color: cell.selected ? theme.accentText : theme.text
                    elide: Text.ElideRight
                }

                Rectangle {
                    anchors.bottom: parent.bottom
                    width: parent.width
                    height: 1
                    color: theme.background
                }
            }
        }
    }
}
