// FocusTooltip: a tooltip that shows on hover and on keyboard focus, after a short delay, and hides with Escape.

import 'package:bodyshell/widgets/focus_tooltip.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

Future<void> _open(WidgetTester tester) {
  return tester.pumpWidget(
    MaterialApp(
      home: Scaffold(
        body: Column(
          children: [
            TextButton(onPressed: () {}, child: const Text('before')),
            FocusTooltip(
              message: 'What it does',
              child: TextButton(onPressed: () {}, child: const Text('Help')),
            ),
            TextButton(onPressed: () {}, child: const Text('after')),
          ],
        ),
      ),
    ),
  );
}

/// Tabs from the button before onto the one with the tooltip.
Future<void> _tabIn(WidgetTester tester) async {
  Focus.of(tester.element(find.text('before'))).requestFocus();
  await tester.pump();
  await tester.sendKeyEvent(LogicalKeyboardKey.tab);
  await tester.pump();
}

final Finder _tip = find.text('What it does');

void main() {
  testWidgets('shows on keyboard focus after a short delay, and Escape hides it', (tester) async {
    await _open(tester);
    await _tabIn(tester);
    expect(Focus.of(tester.element(find.text('Help'))).hasPrimaryFocus, isTrue);

    await tester.pump(const Duration(milliseconds: 300));
    expect(_tip, findsNothing);
    await tester.pump(const Duration(milliseconds: 300));
    await tester.pumpAndSettle();
    expect(_tip, findsOneWidget);

    await tester.sendKeyEvent(LogicalKeyboardKey.escape);
    await tester.pumpAndSettle();
    expect(_tip, findsNothing);
    expect(Focus.of(tester.element(find.text('Help'))).hasPrimaryFocus, isTrue);
  });

  testWidgets('hides when the focus leaves', (tester) async {
    await _open(tester);
    await _tabIn(tester);
    await tester.pump(const Duration(milliseconds: 600));
    await tester.pumpAndSettle();
    expect(_tip, findsOneWidget);

    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pumpAndSettle();
    expect(_tip, findsNothing);
  });

  testWidgets('shows on hover after the same delay', (tester) async {
    await _open(tester);
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: Offset.zero);
    addTearDown(mouse.removePointer);

    await mouse.moveTo(tester.getCenter(find.text('Help')));
    await tester.pump(const Duration(milliseconds: 300));
    expect(_tip, findsNothing);
    await tester.pump(const Duration(milliseconds: 300));
    await tester.pumpAndSettle();
    expect(_tip, findsOneWidget);

    await mouse.moveTo(Offset.zero);
    await tester.pump(const Duration(seconds: 1));
    await tester.pumpAndSettle();
    expect(_tip, findsNothing);
  });
}
