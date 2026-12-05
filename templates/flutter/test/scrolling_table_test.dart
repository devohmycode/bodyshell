// ScrollingTable: Material's DataTable with a header that stays while the rows scroll, sorting from the header and
// a row selected with the mouse or the keyboard.

import 'package:bodyshell/widgets/scrolling_table.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

/// Twenty rows, "Row 01" to "Row 20", sorted by the caller as the table asks.
class _Harness extends StatefulWidget {
  const _Harness();

  @override
  State<_Harness> createState() => _HarnessState();
}

class _HarnessState extends State<_Harness> {
  int? sortColumn;
  bool ascending = true;
  String? selected;

  @override
  Widget build(BuildContext context) {
    final rows = [
      for (var i = 1; i <= 20; i++) ['Row ${i.toString().padLeft(2, '0')}', '${i * 10}'],
    ];
    if (sortColumn != null && !ascending) rows.setAll(0, rows.reversed.toList());
    final index = rows.indexWhere((row) => row.first == selected);
    return ScrollingTable(
      height: 240,
      columns: const [
        ScrollingTableColumn(label: 'Name', flex: 2),
        ScrollingTableColumn(label: 'Size', numeric: true),
      ],
      rows: rows,
      sortColumn: sortColumn,
      sortAscending: ascending,
      onSort: (column, ascending) {
        setState(() {
          sortColumn = column;
          this.ascending = ascending;
        });
      },
      selected: index < 0 ? null : index,
      onSelected: (index) => setState(() => selected = rows[index].first),
    );
  }
}

Future<_HarnessState> _open(WidgetTester tester) async {
  await tester.pumpWidget(
    const MaterialApp(
      home: Scaffold(body: SingleChildScrollView(child: _Harness())),
    ),
  );
  return tester.state<_HarnessState>(find.byType(_Harness));
}

bool _visible(String text) => find.text(text).hitTestable().evaluate().isNotEmpty;

void main() {
  testWidgets('the header stays while the rows scroll, and the columns of both line up', (tester) async {
    await _open(tester);
    final header = tester.getRect(find.text('Name'));
    expect(_visible('Row 01'), isTrue);
    expect(_visible('Row 20'), isFalse);

    await tester.drag(find.text('Row 03'), const Offset(0, -2000));
    await tester.pumpAndSettle();

    expect(tester.getRect(find.text('Name')), header);
    expect(_visible('Row 01'), isFalse);
    expect(_visible('Row 20'), isTrue);
    expect(tester.getTopLeft(find.text('Row 20')).dx, header.left);
  });

  testWidgets('in a narrow space, the table keeps its width and scrolls sideways', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Align(alignment: Alignment.topLeft, child: SizedBox(width: 200, child: _Harness())),
        ),
      ),
    );
    final sideways = find.byWidgetPredicate(
      (widget) => widget is SingleChildScrollView && widget.scrollDirection == Axis.horizontal,
    );
    expect(sideways, findsOneWidget);
    expect(tester.getSize(find.byType(DataTable).first).width, 280);
  });

  testWidgets('a click on a header sorts by its column, and the header shows it', (tester) async {
    final harness = await _open(tester);

    await tester.tap(find.text('Name'));
    await tester.pumpAndSettle();
    expect((harness.sortColumn, harness.ascending), (0, true));
    await tester.tap(find.text('Name'));
    await tester.pumpAndSettle();
    expect((harness.sortColumn, harness.ascending), (0, false));
    expect(_visible('Row 20'), isTrue);
    expect(tester.widget<DataTable>(find.byType(DataTable).first).sortColumnIndex, 0);

    await tester.tap(find.text('Size'));
    await tester.pumpAndSettle();
    expect((harness.sortColumn, harness.ascending), (1, true));
  });

  testWidgets('a click selects a row; the arrows, Home and End move it and keep it in sight', (tester) async {
    final harness = await _open(tester);

    await tester.tap(find.text('Row 02'));
    await tester.pumpAndSettle();
    expect(harness.selected, 'Row 02');
    expect(tester.widget<DataTable>(find.byType(DataTable).last).rows[1].selected, isTrue);

    await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
    await tester.pumpAndSettle();
    expect(harness.selected, 'Row 03');
    await tester.sendKeyEvent(LogicalKeyboardKey.end);
    await tester.pumpAndSettle();
    expect(harness.selected, 'Row 20');
    expect(_visible('Row 20'), isTrue);
    await tester.sendKeyEvent(LogicalKeyboardKey.pageUp);
    await tester.pumpAndSettle();
    expect(harness.selected, 'Row 15');
    await tester.sendKeyEvent(LogicalKeyboardKey.home);
    await tester.pumpAndSettle();
    expect(harness.selected, 'Row 01');
    expect(_visible('Row 01'), isTrue);
  });

  testWidgets('the twenty rows take one tab stop, after one for each header that sorts', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            child: Column(
              children: [
                TextButton(onPressed: () {}, child: const Text('before')),
                const _Harness(),
                TextButton(onPressed: () {}, child: const Text('after')),
              ],
            ),
          ),
        ),
      ),
    );
    final harness = tester.state<_HarnessState>(find.byType(_Harness));
    final header = find.byType(DataTable).first;
    final rows = find.byType(DataTable).last;
    bool inside(FocusNode node, Finder finder) {
      final focused = find.byElementPredicate((element) => element == node.context);
      return find.ancestor(of: focused, matching: finder).evaluate().isNotEmpty;
    }

    Focus.of(tester.element(find.text('before'))).requestFocus();
    await tester.pump();
    final stops = <FocusNode>[];
    for (var press = 0; press < 5; press++) {
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
      final focus = FocusManager.instance.primaryFocus!;
      if (focus == Focus.of(tester.element(find.text('after')))) break;
      stops.add(focus);
    }

    expect(stops, hasLength(3));
    expect(inside(stops[0], header) && inside(stops[1], header), isTrue);
    expect(inside(stops[2], find.byType(ScrollingTable)), isTrue);
    expect(inside(stops[2], header) || inside(stops[2], rows), isFalse);

    // Shift+Tab comes back through the same stops, and on the rows' one the arrows select.
    for (final stop in stops.reversed) {
      await tester.sendKeyDownEvent(LogicalKeyboardKey.shift);
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.shift);
      await tester.pump();
      expect(FocusManager.instance.primaryFocus, stop);
      if (stop == stops.last) {
        await tester.sendKeyEvent(LogicalKeyboardKey.arrowDown);
        await tester.pumpAndSettle();
        expect(harness.selected, 'Row 01');
      }
    }
  });
}
