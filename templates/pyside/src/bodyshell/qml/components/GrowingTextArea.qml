// Several lines of text (textarea): Qt Quick's TextArea, which grows with its text from `minimumLines` up to
// `maximumLines`, then scrolls. Tab leaves it, as it leaves a field. Put it in a FormField, with `control: <id>.area`,
// for its label, hint and error.

import QtQuick
import QtQuick.Controls

ScrollView {
    id: box

    property alias area: area
    property alias text: area.text
    property alias placeholderText: area.placeholderText
    property int minimumLines: 2
    property int maximumLines: 6

    readonly property real paddings: area.topPadding + area.bottomPadding
    readonly property real lowest: minimumLines * metrics.lineSpacing + paddings
    readonly property real highest: maximumLines * metrics.lineSpacing + paddings

    implicitHeight: Math.min(highest, Math.max(lowest, area.implicitHeight))
    contentWidth: availableWidth

    FontMetrics {
        id: metrics

        font: area.font
    }

    TextArea {
        id: area

        wrapMode: TextEdit.Wrap
        Keys.onTabPressed: nextItemInFocusChain(true).forceActiveFocus(Qt.TabFocusReason)
        Keys.onBacktabPressed: nextItemInFocusChain(false).forceActiveFocus(Qt.BacktabFocusReason)
    }
}
