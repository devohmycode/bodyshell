// A table whose header stays in sight while its rows scroll, built on Material's `DataTable`: a click on a column's
// header sorts by it, a click on a row selects it, and the keyboard moves the selection (keyboard_selection.dart).

import 'package:flutter/material.dart';

import 'keyboard_selection.dart';

/// A column of a [ScrollingTable]: its title, its share of the width, and whether it holds numbers (aligned to
/// the end).
class ScrollingTableColumn {
  const ScrollingTableColumn({required this.label, this.flex = 1, this.numeric = false});

  final String label;
  final double flex;
  final bool numeric;
}

/// Rows and columns under a header that does not scroll away.
///
/// The table shows [rows] in the order given: [onSort] says which column to sort by and in which direction, and
/// the caller sorts. [sortColumn] and [sortAscending] mark the sorted column with an arrow. A click on a row, or
/// the arrows, Home, End, Page Up, Page Down and the first letters of the first cell, call [onSelected].
///
/// Material's `DataTable` scrolls as one piece, header included; this one is two of them sharing the widths of
/// their columns: the header alone, then the rows in a box of [height] that scrolls.
class ScrollingTable extends StatefulWidget {
  const ScrollingTable({
    super.key,
    required this.columns,
    required this.rows,
    this.sortColumn,
    this.sortAscending = true,
    this.onSort,
    this.selected,
    this.onSelected,
    this.height = 240,
    this.minWidth,
  });

  final List<ScrollingTableColumn> columns;

  /// The cells, row by row, each row as long as [columns].
  final List<List<String>> rows;

  final int? sortColumn;
  final bool sortAscending;
  final void Function(int column, bool ascending)? onSort;

  /// The index in [rows] of the selected row.
  final int? selected;
  final ValueChanged<int>? onSelected;

  /// The height of the rows' box; the rows scroll inside it.
  final double height;

  /// The narrowest the table gets: in a narrower space, it scrolls sideways. 140 pixels a column when null.
  final double? minWidth;

  @override
  State<ScrollingTable> createState() => _ScrollingTableState();
}

class _ScrollingTableState extends State<ScrollingTable> {
  static const double _rowHeight = 48;
  static const double _margin = 16;
  static const double _spacing = 24;
  final ScrollController _scroll = ScrollController();

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  List<DataColumn> _columns({required bool header}) {
    return [
      for (final (index, column) in widget.columns.indexed)
        DataColumn(
          // The rows' own header is there only to give the columns their widths: it takes no room.
          // A label too long for its column ends in an ellipsis; its tooltip gives it whole.
          label: header
              ? Flexible(child: Text(column.label, overflow: TextOverflow.ellipsis, softWrap: false))
              : const SizedBox.shrink(),
          tooltip: header ? column.label : null,
          numeric: column.numeric,
          columnWidth: FlexColumnWidth(column.flex),
          onSort: header && widget.onSort != null ? (_, ascending) => widget.onSort!(index, ascending) : null,
        ),
    ];
  }

  /// Selects a row and scrolls it into the box.
  void _select(int index) {
    widget.onSelected?.call(index);
    if (!_scroll.hasClients) return;
    final top = index * _rowHeight;
    final position = _scroll.position;
    if (top < position.pixels) {
      _scroll.jumpTo(top);
    } else if (top + _rowHeight > position.pixels + position.viewportDimension) {
      _scroll.jumpTo((top + _rowHeight - position.viewportDimension).clamp(0, position.maxScrollExtent));
    }
  }

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final minWidth = widget.minWidth ?? widget.columns.length * 140;
    final table = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        DataTable(
          horizontalMargin: _margin,
          columnSpacing: _spacing,
          columns: _columns(header: true),
          rows: const [],
          sortColumnIndex: widget.sortColumn,
          sortAscending: widget.sortAscending,
        ),
        KeyboardSelection(
          count: widget.rows.length,
          selected: widget.selected,
          onSelected: _select,
          labelOf: (index) => widget.rows[index].first,
          pageSize: (widget.height / _rowHeight).floor(),
          builder: (context, focused) => DecoratedBox(
            position: DecorationPosition.foreground,
            decoration: BoxDecoration(
              border: focused ? Border.all(color: scheme.primary, width: 2) : null,
              borderRadius: BorderRadius.circular(4),
            ),
            child: SizedBox(
              height: widget.height,
              child: Scrollbar(
                controller: _scroll,
                child: SingleChildScrollView(
                  controller: _scroll,
                  child: DataTable(
                    headingRowHeight: 0,
                    horizontalMargin: _margin,
                    columnSpacing: _spacing,
                    dataRowMinHeight: _rowHeight,
                    dataRowMaxHeight: _rowHeight,
                    showCheckboxColumn: false,
                    columns: _columns(header: false),
                    rows: [
                      for (final (index, row) in widget.rows.indexed)
                        DataRow(
                          selected: index == widget.selected,
                          onSelectChanged: widget.onSelected == null ? null : (_) => widget.onSelected!(index),
                          cells: [
                            for (final cell in row)
                              DataCell(Text(cell, overflow: TextOverflow.ellipsis, softWrap: false)),
                          ],
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
    return LayoutBuilder(
      builder: (context, constraints) {
        if (constraints.maxWidth >= minWidth) return table;
        return SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: SizedBox(width: minWidth, child: table),
        );
      },
    );
  }
}
