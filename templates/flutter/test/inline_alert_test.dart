// InlineAlert: a message inside the page, in four kinds, each with its icon and its colour, with an optional
// action; its title stays readable on the page whatever the accent and the brightness.

import 'dart:math' as math;

import 'package:bodyshell/theme/app_theme.dart';
import 'package:bodyshell/widgets/inline_alert.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

double _contrast(Color a, Color b) {
  final lighter = math.max(a.computeLuminance(), b.computeLuminance());
  final darker = math.min(a.computeLuminance(), b.computeLuminance());
  return (lighter + 0.05) / (darker + 0.05);
}

Future<void> _show(WidgetTester tester, Widget child) {
  return tester.pumpWidget(
    MaterialApp(
      theme: buildTheme(seed: AppColors.seed, brightness: Brightness.light),
      home: Scaffold(body: child),
    ),
  );
}

/// Accents someone could pick: the default one, a hue every 30 degrees, and pure yellow, the hardest to read on.
final List<Color> _accents = [
  AppColors.seed,
  for (var hue = 0.0; hue < 360; hue += 30) HSLColor.fromAHSL(1, hue, 0.7, 0.5).toColor(),
  const Color(0xFFFFFF00),
];

void main() {
  testWidgets('each kind has its icon, and its title and border take its colour', (tester) async {
    for (final (kind, icon) in [
      (AlertKind.info, Icons.info_outline),
      (AlertKind.success, Icons.check_circle_outline),
      (AlertKind.warning, Icons.warning_amber_outlined),
      (AlertKind.error, Icons.error_outline),
    ]) {
      await _show(tester, InlineAlert(kind: kind, title: 'Title', text: 'Text'));
      final theme = Theme.of(tester.element(find.byType(InlineAlert)));
      final (color, _) = alertLook(theme, kind);
      expect(find.byIcon(icon), findsOneWidget);
      expect(tester.widget<Icon>(find.byIcon(icon)).color, color);
      expect(tester.widget<Text>(find.text('Title')).style!.color, color);
      expect(find.text('Text'), findsOneWidget);
    }
  });

  testWidgets('an action is optional, and acts', (tester) async {
    var retried = false;
    await _show(tester, const InlineAlert(kind: AlertKind.error, title: 'Failed', text: 'No answer'));
    expect(find.byType(TextButton), findsNothing);

    await _show(
      tester,
      InlineAlert(
        kind: AlertKind.error,
        title: 'Failed',
        text: 'No answer',
        action: TextButton(onPressed: () => retried = true, child: const Text('Retry')),
      ),
    );
    await tester.tap(find.text('Retry'));
    expect(retried, isTrue);
  });

  test('the colour of every kind is readable on the surface, in light and in dark, whatever the accent', () {
    for (final brightness in Brightness.values) {
      for (final accent in _accents) {
        final theme = buildTheme(seed: accent, brightness: brightness);
        for (final kind in AlertKind.values) {
          final (color, _) = alertLook(theme, kind);
          expect(
            _contrast(color, theme.colorScheme.surface),
            greaterThanOrEqualTo(4.5),
            reason: '$kind, #${accent.toARGB32().toRadixString(16)}, ${brightness.name}',
          );
        }
      }
    }
  });
}
