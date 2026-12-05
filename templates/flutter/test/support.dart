// What the widget tests share: opening the app in a window of a given size, and doing with the keyboard what a
// tap does with the mouse.

import 'package:bodyshell/app.dart';
import 'package:bodyshell/l10n/app_localizations.dart';
import 'package:bodyshell/settings/settings_controller.dart';
import 'package:bodyshell/settings/settings_store.dart';
import 'package:bodyshell/shell/destinations.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

/// The desktop systems the app runs on: a test with `variant: desktop` runs once as each of them.
final TargetPlatformVariant desktop = TargetPlatformVariant.desktop();

/// Opens the app in a window of [size], as a launch would, with the settings of [store] (kept in memory when
/// none is given). [deviceLanguage] is the language of the device, English when left out.
Future<SettingsController> openApp(
  WidgetTester tester, {
  SettingsStore? store,
  Size size = const Size(1280, 800),
  Locale deviceLanguage = const Locale('en', 'US'),
}) async {
  tester.view.physicalSize = size;
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  tester.platformDispatcher.localesTestValue = [deviceLanguage];
  addTearDown(tester.platformDispatcher.clearLocalesTestValue);

  final settings = SettingsController(store ?? MemorySettingsStore());
  // A key of its own makes each call a new launch: nothing of a previous app stays.
  await tester.pumpWidget(App(key: UniqueKey(), settings: settings));
  await tester.pumpAndSettle();
  return settings;
}

/// The texts of the app in the language it shows.
AppLocalizations textsOf(WidgetTester tester) {
  return AppLocalizations.of(tester.element(find.byType(Scaffold).first));
}

/// The theme the app shows.
ThemeData themeOf(WidgetTester tester) => Theme.of(tester.element(find.byType(Scaffold).first));

/// The navigation pane.
final Finder pane = find.byType(NavigationRail);

/// An item of the navigation pane, by the icon it shows while its page is closed.
Finder paneItem(IconData icon) => find.descendant(of: pane, matching: find.byIcon(icon));

/// The page on screen, by the id of its destination.
Finder page(String id) => find.byKey(ValueKey<String>(id));

/// Opens a page from the navigation pane, with the mouse.
Future<void> openPage(WidgetTester tester, String id) async {
  await tester.tap(paneItem(destinations.firstWhere((destination) => destination.id == id).icon));
  await tester.pumpAndSettle();
}

/// The keyboard focus of the control that holds what [control] finds.
FocusNode focusOf(WidgetTester tester, Finder control) {
  final inside = find.descendant(of: control, matching: find.byWidgetPredicate((_) => true)).evaluate();
  return Focus.of(inside.isEmpty ? tester.element(control) : inside.last, createDependency: false);
}

/// Gives the keyboard focus to a control, then presses [key]: what someone without a mouse does.
Future<void> pressOn(WidgetTester tester, Finder control, [LogicalKeyboardKey key = LogicalKeyboardKey.enter]) async {
  focusOf(tester, control).requestFocus();
  await tester.pump();
  await tester.sendKeyEvent(key);
  await tester.pumpAndSettle();
}
