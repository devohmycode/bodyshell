// The confirm dialog on its own: what it answers, with the mouse and with the keyboard.

import 'package:bodyshell/widgets/confirm_dialog.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_test/flutter_test.dart';

/// A bare app with one button that opens the dialog; the list it gives fills with the dialog's answers.
Future<List<bool>> openHost(
  WidgetTester tester, {
  Locale locale = const Locale('en'),
  String? cancelLabel,
  bool destructive = false,
}) async {
  final answers = <bool>[];
  await tester.pumpWidget(
    MaterialApp(
      locale: locale,
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
      supportedLocales: const [Locale('en'), Locale('fr')],
      home: Scaffold(
        body: Builder(
          builder: (context) => Center(
            child: OutlinedButton(
              onPressed: () async {
                final confirmed = await showConfirmDialog(
                  context,
                  title: 'Empty the bin?',
                  message: 'Its 3 files will be deleted.',
                  confirmLabel: 'Empty',
                  cancelLabel: cancelLabel,
                  destructive: destructive,
                );
                answers.add(confirmed);
              },
              child: const Text('Open'),
            ),
          ),
        ),
      ),
    ),
  );
  return answers;
}

Future<void> open(WidgetTester tester) async {
  await tester.tap(find.text('Open'));
  await tester.pumpAndSettle();
}

Future<void> press(WidgetTester tester, LogicalKeyboardKey key) async {
  await tester.sendKeyEvent(key);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('shows its title, its message and its two buttons', (tester) async {
    await openHost(tester);
    await open(tester);

    expect(find.text('Empty the bin?'), findsOneWidget);
    expect(find.text('Its 3 files will be deleted.'), findsOneWidget);
    expect(find.widgetWithText(TextButton, 'Cancel'), findsOneWidget);
    expect(find.widgetWithText(FilledButton, 'Empty'), findsOneWidget);
  });

  testWidgets('answers true when the action is clicked, false when Cancel is', (tester) async {
    final answers = await openHost(tester);

    await open(tester);
    await tester.tap(find.text('Empty'));
    await tester.pumpAndSettle();
    await open(tester);
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();

    expect(answers, [true, false]);
    expect(find.byType(AlertDialog), findsNothing);
  });

  testWidgets('answers false to Escape and to a click beside it', (tester) async {
    final answers = await openHost(tester);

    await open(tester);
    await press(tester, LogicalKeyboardKey.escape);
    await open(tester);
    await tester.tapAt(const Offset(8, 8));
    await tester.pumpAndSettle();

    expect(answers, [false, false]);
    expect(find.byType(AlertDialog), findsNothing);
  });

  testWidgets('opens with the focus on Cancel: Enter cancels, Tab then Enter confirms', (tester) async {
    final answers = await openHost(tester);

    await open(tester);
    await press(tester, LogicalKeyboardKey.enter);
    await open(tester);
    await press(tester, LogicalKeyboardKey.tab);
    await press(tester, LogicalKeyboardKey.enter);
    await open(tester);
    await press(tester, LogicalKeyboardKey.tab);
    await press(tester, LogicalKeyboardKey.space);

    expect(answers, [false, true, true]);
  }, variant: TargetPlatformVariant.desktop());

  testWidgets("Cancel takes Material's text in the language of the app, or the text given", (tester) async {
    await openHost(tester, locale: const Locale('fr'));
    await open(tester);
    expect(find.widgetWithText(TextButton, 'Annuler'), findsOneWidget);
    await press(tester, LogicalKeyboardKey.escape);

    await openHost(tester, cancelLabel: 'Keep them');
    await open(tester);
    expect(find.widgetWithText(TextButton, 'Keep them'), findsOneWidget);
  });

  testWidgets('an action that destroys takes the colour of danger', (tester) async {
    await openHost(tester, destructive: true);
    await open(tester);

    final action = tester.widget<FilledButton>(find.widgetWithText(FilledButton, 'Empty'));
    final scheme = Theme.of(tester.element(find.byType(AlertDialog))).colorScheme;
    expect(action.style?.backgroundColor?.resolve({}), scheme.error);
    expect(action.style?.foregroundColor?.resolve({}), scheme.onError);
  });
}
