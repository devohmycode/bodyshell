// showToast: a snack bar that goes away by itself, stays while the pointer is on it, has four kinds and an
// optional action, never takes the focus and is announced to assistive technology.

import 'dart:math' as math;

import 'package:bodyshell/theme/app_theme.dart';
import 'package:bodyshell/widgets/toast.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

double _contrast(Color a, Color b) {
  final lighter = math.max(a.computeLuminance(), b.computeLuminance());
  final darker = math.min(a.computeLuminance(), b.computeLuminance());
  return (lighter + 0.05) / (darker + 0.05);
}

/// Opens a page with one button, and gives a context to show toasts from.
Future<BuildContext> _open(WidgetTester tester) async {
  await tester.pumpWidget(
    MaterialApp(
      theme: buildTheme(seed: AppColors.seed, brightness: Brightness.light),
      home: Scaffold(
        body: Center(child: TextButton(onPressed: () {}, child: const Text('elsewhere'))),
      ),
    ),
  );
  return tester.element(find.text('elsewhere'));
}

/// Accents someone could pick: the default one, a hue every 30 degrees, and pure yellow, the hardest to read on.
final List<Color> _accents = [
  AppColors.seed,
  for (var hue = 0.0; hue < 360; hue += 30) HSLColor.fromAHSL(1, hue, 0.7, 0.5).toColor(),
  const Color(0xFFFFFF00),
];

void main() {
  testWidgets('goes away by itself after its time', (tester) async {
    final context = await _open(tester);
    showToast(context, message: 'Saved', duration: const Duration(seconds: 4));
    await tester.pumpAndSettle();
    expect(find.text('Saved'), findsOneWidget);

    await tester.pump(const Duration(seconds: 3));
    expect(find.text('Saved'), findsOneWidget);
    await tester.pump(const Duration(seconds: 2));
    await tester.pumpAndSettle();
    expect(find.text('Saved'), findsNothing);
  });

  testWidgets('fits a window as narrow as a phone', (tester) async {
    tester.view.physicalSize = const Size(360, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final context = await _open(tester);

    showToast(context, message: 'Saved', kind: ToastKind.error, actionLabel: 'Retry', onAction: () {});
    await tester.pumpAndSettle();
    expect(tester.getSize(find.byType(SnackBar)).width, lessThanOrEqualTo(360));
    await tester.tap(find.text('Retry'));
    await tester.pumpAndSettle();
  });

  testWidgets('stays while the pointer is on it, then goes', (tester) async {
    final context = await _open(tester);
    final mouse = await tester.createGesture(kind: PointerDeviceKind.mouse);
    await mouse.addPointer(location: Offset.zero);
    addTearDown(mouse.removePointer);

    showToast(context, message: 'Saved');
    await tester.pumpAndSettle();
    await mouse.moveTo(tester.getCenter(find.text('Saved')));
    await tester.pump(const Duration(seconds: 10));
    expect(find.text('Saved'), findsOneWidget);

    await mouse.moveTo(Offset.zero);
    await tester.pump(const Duration(seconds: 5));
    await tester.pumpAndSettle();
    expect(find.text('Saved'), findsNothing);
  });

  testWidgets('each kind has its icon; the action acts and closes the toast', (tester) async {
    final context = await _open(tester);
    for (final (kind, icon) in [
      (ToastKind.info, Icons.info_outline),
      (ToastKind.success, Icons.check_circle_outline),
      (ToastKind.warning, Icons.warning_amber_outlined),
      (ToastKind.error, Icons.error_outline),
    ]) {
      showToast(context, message: kind.name, kind: kind);
      await tester.pumpAndSettle();
      expect(find.descendant(of: find.byType(SnackBar), matching: find.byIcon(icon)), findsOneWidget);
      await tester.pump(const Duration(seconds: 5));
      await tester.pumpAndSettle();
    }

    var undone = false;
    showToast(context, message: 'Deleted', actionLabel: 'Undo', onAction: () => undone = true);
    await tester.pumpAndSettle();
    await tester.tap(find.text('Undo'));
    await tester.pumpAndSettle();
    expect(undone, isTrue);
    expect(find.text('Deleted'), findsNothing);
  });

  testWidgets('never takes the focus, and is a live region for assistive technology', (tester) async {
    final context = await _open(tester);
    final button = Focus.of(tester.element(find.text('elsewhere')));
    button.requestFocus();
    await tester.pump();

    showToast(context, message: 'Saved', actionLabel: 'Undo', onAction: () {});
    await tester.pumpAndSettle();
    expect(button.hasPrimaryFocus, isTrue);
    final live = find.ancestor(
      of: find.text('Saved'),
      matching: find.byWidgetPredicate((widget) => widget is Semantics && widget.properties.liveRegion == true),
    );
    expect(live, findsWidgets);
    await tester.pump(const Duration(seconds: 5));
    await tester.pumpAndSettle();
  });

  testWidgets('with assistive technology on, a toast with an action stays until it is closed', (tester) async {
    tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(
      accessibleNavigation: true,
    );
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    final context = await _open(tester);

    showToast(context, message: 'Deleted', actionLabel: 'Undo', onAction: () {});
    await tester.pumpAndSettle();
    await tester.pump(const Duration(seconds: 10));
    expect(find.text('Deleted'), findsOneWidget);
    await tester.tap(find.text('Undo'));
    await tester.pumpAndSettle();
    expect(find.text('Deleted'), findsNothing);
  });

  test('the icon of every kind stands out on the snack bar, in light and in dark, whatever the accent', () {
    for (final brightness in Brightness.values) {
      for (final accent in _accents) {
        final theme = buildTheme(seed: accent, brightness: brightness);
        for (final kind in ToastKind.values) {
          final (color, _) = toastLook(theme, kind);
          // 3:1, the WCAG contrast of a meaningful graphic.
          expect(
            _contrast(color, theme.colorScheme.inverseSurface),
            greaterThanOrEqualTo(3),
            reason: '$kind, #${accent.toARGB32().toRadixString(16)}, ${brightness.name}',
          );
        }
        expect(_contrast(theme.colorScheme.inversePrimary, theme.colorScheme.inverseSurface), greaterThanOrEqualTo(4.5));
      }
    }
  });
}
