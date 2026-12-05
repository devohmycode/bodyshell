// KeyboardSelection: one tab stop for a set of items, whose selection the arrows, Home, End, Page Up, Page Down
// and the first letters move, and Enter opens.

import 'package:bodyshell/widgets/keyboard_selection.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

const List<String> _fruits = ['Apple', 'Apricot', 'Banana', 'Blueberry', 'Cherry', 'Date', 'Fig', 'Grape'];

/// A column (or a row) of fruits under a KeyboardSelection, a button before it and one after it.
class _Harness extends StatefulWidget {
  const _Harness({super.key, this.axis = Axis.vertical, this.pageSize = 3});

  final Axis axis;
  final int? pageSize;

  @override
  State<_Harness> createState() => _HarnessState();
}

class _HarnessState extends State<_Harness> {
  int? selected;
  int? opened;
  bool focused = false;

  @override
  Widget build(BuildContext context) {
    final items = [
      for (final (index, fruit) in _fruits.indexed)
        ListTile(title: Text(fruit), selected: selected == index, onTap: () => setState(() => selected = index)),
    ];
    return Column(
      children: [
        TextButton(onPressed: () {}, child: const Text('before')),
        KeyboardSelection(
          axis: widget.axis,
          count: _fruits.length,
          selected: selected,
          onSelected: (index) => setState(() => selected = index),
          onOpen: (index) => setState(() => opened = index),
          labelOf: (index) => _fruits[index],
          pageSize: widget.pageSize,
          builder: (context, focused) {
            this.focused = focused;
            return widget.axis == Axis.vertical
                ? Column(children: items)
                : Row(children: [for (final item in items) Expanded(child: item)]);
          },
        ),
        TextButton(onPressed: () {}, child: const Text('after')),
      ],
    );
  }
}

Future<_HarnessState> _open(WidgetTester tester, {Axis axis = Axis.vertical, TextDirection? direction}) async {
  await tester.pumpWidget(
    MaterialApp(
      home: Scaffold(
        body: Directionality(textDirection: direction ?? TextDirection.ltr, child: _Harness(key: UniqueKey(), axis: axis)),
      ),
    ),
  );
  return tester.state<_HarnessState>(find.byType(_Harness));
}

Future<void> _press(WidgetTester tester, LogicalKeyboardKey key) async {
  await tester.sendKeyEvent(key);
  await tester.pump();
}

/// Tabs from the button before the items onto them.
Future<void> _tabIn(WidgetTester tester) async {
  Focus.of(tester.element(find.text('before'))).requestFocus();
  await tester.pump();
  await _press(tester, LogicalKeyboardKey.tab);
}

void main() {
  testWidgets('the items take one tab stop, with a focus ring for the keyboard', (tester) async {
    final harness = await _open(tester);
    await _tabIn(tester);
    expect(harness.focused, isTrue);

    await _press(tester, LogicalKeyboardKey.tab);
    expect(harness.focused, isFalse);
    expect(Focus.of(tester.element(find.text('after'))).hasFocus, isTrue);
  });

  testWidgets('the arrows, Home, End, Page Up and Page Down move the selection, within the items', (tester) async {
    final harness = await _open(tester);
    await _tabIn(tester);

    await _press(tester, LogicalKeyboardKey.arrowDown);
    expect(harness.selected, 0);
    await _press(tester, LogicalKeyboardKey.arrowUp);
    expect(harness.selected, 0);
    await _press(tester, LogicalKeyboardKey.arrowDown);
    expect(harness.selected, 1);
    await _press(tester, LogicalKeyboardKey.pageDown);
    expect(harness.selected, 4);
    await _press(tester, LogicalKeyboardKey.end);
    expect(harness.selected, _fruits.length - 1);
    await _press(tester, LogicalKeyboardKey.arrowDown);
    expect(harness.selected, _fruits.length - 1);
    await _press(tester, LogicalKeyboardKey.pageUp);
    expect(harness.selected, _fruits.length - 4);
    await _press(tester, LogicalKeyboardKey.home);
    expect(harness.selected, 0);
    // The arrows of the other axis do nothing.
    await _press(tester, LogicalKeyboardKey.arrowRight);
    expect(harness.selected, 0);
  });

  testWidgets('the first letters go to an item; the same letter again goes to the next one', (tester) async {
    final harness = await _open(tester);
    await _tabIn(tester);

    await _press(tester, LogicalKeyboardKey.keyB);
    expect(_fruits[harness.selected!], 'Banana');
    await _press(tester, LogicalKeyboardKey.keyB);
    expect(_fruits[harness.selected!], 'Blueberry');

    await tester.pump(const Duration(seconds: 1));
    await _press(tester, LogicalKeyboardKey.keyA);
    await _press(tester, LogicalKeyboardKey.keyP);
    await _press(tester, LogicalKeyboardKey.keyR);
    expect(_fruits[harness.selected!], 'Apricot');

    await tester.pump(const Duration(seconds: 1));
    await _press(tester, LogicalKeyboardKey.keyG);
    expect(_fruits[harness.selected!], 'Grape');
    await tester.pump(const Duration(seconds: 1));
  });

  testWidgets('Enter opens the selected item; a click selects one and brings the keyboard', (tester) async {
    final harness = await _open(tester);

    await tester.tap(find.text('Cherry'));
    await tester.pump();
    expect(harness.selected, 4);
    await _press(tester, LogicalKeyboardKey.enter);
    expect(harness.opened, 4);
    await _press(tester, LogicalKeyboardKey.arrowDown);
    expect(harness.selected, 5);
  });

  testWidgets('in a row, Left and Right move the selection, the other way round from right to left', (tester) async {
    var harness = await _open(tester, axis: Axis.horizontal);
    await _tabIn(tester);
    await _press(tester, LogicalKeyboardKey.arrowRight);
    await _press(tester, LogicalKeyboardKey.arrowRight);
    expect(harness.selected, 1);
    await _press(tester, LogicalKeyboardKey.arrowDown);
    expect(harness.selected, 1);

    harness = await _open(tester, axis: Axis.horizontal, direction: TextDirection.rtl);
    await _tabIn(tester);
    await _press(tester, LogicalKeyboardKey.arrowLeft);
    await _press(tester, LogicalKeyboardKey.arrowLeft);
    expect(harness.selected, 1);
    await _press(tester, LogicalKeyboardKey.arrowRight);
    expect(harness.selected, 0);
  });

  testWidgets('no arrow takes the focus out of the items, at their ends or across them', (tester) async {
    // A row, with a button above it and one below: Flutter's own arrows would go to them.
    var harness = await _open(tester, axis: Axis.horizontal);
    await _tabIn(tester);
    await _press(tester, LogicalKeyboardKey.arrowRight);
    for (final key in [LogicalKeyboardKey.arrowDown, LogicalKeyboardKey.arrowUp, LogicalKeyboardKey.arrowLeft]) {
      await _press(tester, key);
      expect(harness.focused, isTrue, reason: '$key');
      expect(harness.selected, 0, reason: '$key');
    }

    // A column, at its first and its last item.
    harness = await _open(tester);
    await _tabIn(tester);
    await _press(tester, LogicalKeyboardKey.arrowUp);
    await _press(tester, LogicalKeyboardKey.arrowUp);
    expect((harness.focused, harness.selected), (true, 0));
    await _press(tester, LogicalKeyboardKey.end);
    await _press(tester, LogicalKeyboardKey.arrowDown);
    await _press(tester, LogicalKeyboardKey.arrowLeft);
    await _press(tester, LogicalKeyboardKey.arrowRight);
    expect((harness.focused, harness.selected), (true, _fruits.length - 1));
  });

  testWidgets('without a page size, Page Up and Page Down scroll the page instead', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            child: Column(
              children: [
                _Harness(axis: Axis.horizontal, pageSize: null),
                SizedBox(height: 3000),
              ],
            ),
          ),
        ),
      ),
    );
    final harness = tester.state<_HarnessState>(find.byType(_Harness));
    await _tabIn(tester);
    await _press(tester, LogicalKeyboardKey.arrowRight);
    await _press(tester, LogicalKeyboardKey.pageDown);
    await tester.pumpAndSettle();
    expect(harness.selected, 0);
    expect(harness.focused, isTrue);
    expect(tester.state<ScrollableState>(find.byType(Scrollable).first).position.pixels, greaterThan(0));
  });
}
