# Table

ScrollingTable, built on Material's DataTable: the header stays while the rows scroll, a click on a header sorts by its column, a click or the arrows select a row.

## Installing

```bash
npx create-bodyshell add table                 # in a project made by create-bodyshell (flutter)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/flutter/table.json   # in any dart ^3.11.4 project
```

In a project not made by create-bodyshell, the [base item](base.md) comes first.

## What it brings

- `lib/widgets/scrolling_table.dart`
- `test/scrolling_table_test.dart`
- the components it uses: [keyboard-selection](keyboard-selection.md)

## Example

From `lib/pages/components_page.dart`, line 713:

```dart
// The header stays while the rows scroll; a click on a header sorts, a click or the arrows select a row
// (scrolling_table.dart).
child: ScrollingTable(
  columns: [
    ScrollingTableColumn(label: l10n.galleryTableName, flex: 3),
    ScrollingTableColumn(label: l10n.galleryTableKind, flex: 2),
    ScrollingTableColumn(label: l10n.galleryTableSize, flex: 2, numeric: true),
  ],
  rows: [
    for (final file in files) [file.name, kindOf(file.kind), number.format(file.size)],
  ],
  sortColumn: _sortColumn,
  sortAscending: _sortAscending,
  onSort: (column, ascending) {
    setState(() {
      _sortColumn = column;
      _sortAscending = ascending;
    });
  },
  selected: selected < 0 ? null : selected,
  onSelected: (index) => setState(() => _file = files[index].name),
),
```
