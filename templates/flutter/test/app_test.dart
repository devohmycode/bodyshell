// The window: its navigation pane and its pages, used with the mouse and with the keyboard.

import 'dart:io';

import 'package:bodyshell/app_info.dart';
import 'package:bodyshell/l10n/app_localizations.dart';
import 'package:bodyshell/l10n/languages.dart';
import 'package:bodyshell/settings/app_settings.dart';
import 'package:bodyshell/settings/settings_store.dart';
import 'package:bodyshell/shell/app_shell.dart';
import 'package:bodyshell/shell/destinations.dart';
import 'package:bodyshell/theme/accents.dart';
import 'package:bodyshell/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

import 'support.dart';

double paneWidth(WidgetTester tester) => tester.getSize(pane).width;

void main() {
  for (final language in ['en', 'fr']) {
    testWidgets('commands, compact spacing and keyboard focus in $language', (tester) async {
      final settings = await openApp(tester, size: const Size(640, 560), deviceLanguage: Locale(language));
      final l10n = textsOf(tester);
      final commands = find.byTooltip(l10n.commandsTitle);
      final trigger = focusOf(tester, commands);
      trigger.requestFocus();
      await tester.pump();
      await tester.sendKeyDownEvent(LogicalKeyboardKey.controlLeft);
      await tester.sendKeyEvent(LogicalKeyboardKey.keyK);
      await tester.sendKeyUpEvent(LogicalKeyboardKey.controlLeft);
      await tester.pumpAndSettle();
      expect(find.byType(SimpleDialog), findsOneWidget);
      await tester.sendKeyEvent(LogicalKeyboardKey.escape);
      await tester.pumpAndSettle();
      expect(trigger.hasFocus, isTrue);

      await tester.tap(commands);
      await tester.pumpAndSettle();
      await tester.enterText(find.byType(TextField), l10n.navAppearance);
      await tester.pump();
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pumpAndSettle();
      expect(page('appearance'), findsOneWidget);
      for (final label in [l10n.compactSpacing, l10n.reduceMotion]) {
        final tile = find.widgetWithText(SwitchListTile, label);
        await tester.ensureVisible(tile);
        await tester.pumpAndSettle();
        await tester.tap(tile);
        await tester.pumpAndSettle();
        final text = tester.renderObject<RenderParagraph>(find.text(label));
        expect(text.didExceedMaxLines, isFalse);
        expect(text.size.width, lessThan(tester.getSize(tile).width));
      }
      expect(settings.settings.compact, isTrue);
      expect(settings.settings.reduceMotion, isTrue);
      expect(AppSettings.fromJson(settings.settings.toJson()), settings.settings);
      trigger.requestFocus();
      await tester.pump();
      settings.setThemeMode(ThemeMode.dark);
      await tester.pumpAndSettle();
      expect(trigger.hasFocus, isTrue);
      await tester.sendKeyEvent(LogicalKeyboardKey.enter);
      await tester.pumpAndSettle();
      expect(find.byType(SimpleDialog), findsOneWidget);
    });
  }

  group('the navigation pane', () {
    testWidgets('shows the name of the app and every page, and opens on the first one', (tester) async {
      await openApp(tester);
      final l10n = textsOf(tester);

      expect(find.descendant(of: pane, matching: find.text(l10n.appName)), findsOneWidget);
      for (final destination in destinations) {
        expect(find.descendant(of: pane, matching: find.text(destination.label(l10n))), findsOneWidget);
      }
      expect(page(destinations.first.id), findsOneWidget);
    }, variant: desktop);

    testWidgets('leaves the page the rest of the window, from its top to its bottom', (tester) async {
      await openApp(tester, size: const Size(1280, 2400));

      for (final destination in destinations.reversed) {
        await tester.tap(paneItem(destination.icon));
        await tester.pumpAndSettle();
        final shown = tester.getRect(page(destination.id));
        expect(shown.top, 0, reason: destination.id);
        expect(shown.bottom, 2400, reason: destination.id);
        expect(shown.right, 1280, reason: destination.id);
        expect(shown.left, tester.getRect(pane).right + 1, reason: destination.id);
      }
    });

    testWidgets('opens each page with the mouse and with the keyboard', (tester) async {
      await openApp(tester);

      for (final destination in destinations.reversed) {
        await tester.tap(paneItem(destination.icon));
        await tester.pumpAndSettle();
        expect(page(destination.id), findsOneWidget);
      }
      for (final destination in destinations.skip(1)) {
        await pressOn(tester, paneItem(destination.icon));
        expect(page(destination.id), findsOneWidget);
      }
    }, variant: desktop);

    testWidgets('folds to its icons, unfolds, and is found as it was left at the next launch', (tester) async {
      final store = MemorySettingsStore();
      await openApp(tester, store: store);
      final l10n = textsOf(tester);
      final unfolded = paneWidth(tester);

      await tester.tap(find.byTooltip(l10n.navFold));
      await tester.pumpAndSettle();
      final folded = paneWidth(tester);
      expect(folded, lessThan(unfolded));
      expect(store.values?['navCollapsed'], isTrue);
      // Folded, each icon says the name of its page.
      expect(find.byTooltip(l10n.navAbout), findsOneWidget);

      await openApp(tester, store: store);
      expect(paneWidth(tester), folded);

      await pressOn(tester, find.byTooltip(l10n.navUnfold), LogicalKeyboardKey.space);
      expect(paneWidth(tester), unfolded);
      expect(store.values?['navCollapsed'], isFalse);
    }, variant: desktop);

    testWidgets('stays folded in a narrow window, without the button that unfolds it', (tester) async {
      final settings = await openApp(tester, size: const Size(unfoldFromWidth - 1, 800));
      final l10n = textsOf(tester);
      final folded = paneWidth(tester);

      expect(settings.navCollapsed, isFalse);
      expect(find.byTooltip(l10n.navFold), findsNothing);
      expect(find.byTooltip(l10n.navUnfold), findsNothing);
      expect(find.byTooltip(l10n.navAbout), findsOneWidget);

      await openApp(tester, size: const Size(unfoldFromWidth, 800));
      expect(paneWidth(tester), greaterThan(folded));
    });

    testWidgets('takes the Tab key before the page does', (tester) async {
      await openApp(tester);
      bool focusInPane() {
        final focused = FocusManager.instance.primaryFocus?.context;
        return focused?.findAncestorWidgetOfExactType<NavigationRail>() != null;
      }

      // Every page, then the commands and fold buttons.
      for (var stop = 1; stop <= destinations.length + 2; stop++) {
        await tester.sendKeyEvent(LogicalKeyboardKey.tab);
        await tester.pump();
        expect(focusInPane(), isTrue, reason: 'Tab $stop');
      }
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
      await tester.pump();
      expect(focusInPane(), isFalse);
      expect(FocusManager.instance.primaryFocus?.context?.findAncestorWidgetOfExactType<KeyedSubtree>(), isNotNull);
    }, variant: desktop);
  });

  group('the home page', () {
    testWidgets('opens the Appearance page from its button', (tester) async {
      await openApp(tester);
      final l10n = textsOf(tester);
      expect(find.text(l10n.homeTitle), findsOneWidget);

      await tester.tap(find.text(l10n.homeOpenAppearance));
      await tester.pumpAndSettle();
      expect(page('appearance'), findsOneWidget);

      await openApp(tester);
      await pressOn(tester, find.text(l10n.homeOpenAppearance));
      expect(page('appearance'), findsOneWidget);
    }, variant: desktop);
  });

  group('the Appearance page', () {
    testWidgets('changes the theme at once and saves it', (tester) async {
      final store = MemorySettingsStore();
      await openApp(tester, store: store);
      await openPage(tester, 'appearance');
      final l10n = textsOf(tester);
      expect(themeOf(tester).brightness, Brightness.light);

      await tester.tap(find.text(l10n.themeModeDark));
      await tester.pumpAndSettle();
      expect(themeOf(tester).brightness, Brightness.dark);
      expect(store.values?['themeMode'], 'dark');

      await pressOn(tester, find.text(l10n.themeModeLight), LogicalKeyboardKey.space);
      expect(themeOf(tester).brightness, Brightness.light);
      expect(store.values?['themeMode'], 'light');
    }, variant: desktop);

    testWidgets('follows the device while the theme is System', (tester) async {
      tester.platformDispatcher.platformBrightnessTestValue = Brightness.dark;
      addTearDown(tester.platformDispatcher.clearPlatformBrightnessTestValue);

      await openApp(tester);
      expect(themeOf(tester).brightness, Brightness.dark);
    });

    testWidgets('draws the colour scheme from the accent picked', (tester) async {
      final store = MemorySettingsStore();
      final settings = await openApp(tester, store: store);
      await openPage(tester, 'appearance');
      final l10n = textsOf(tester);
      final teal = accentSwatches[2];
      final red = accentSwatches[6];

      await tester.tap(find.text(teal.name(l10n)));
      await tester.pumpAndSettle();
      expect(colorToHex(settings.accent), colorToHex(teal.color));
      expect(
        themeOf(tester).colorScheme.primary,
        buildTheme(seed: teal.color, brightness: Brightness.light).colorScheme.primary,
      );
      expect(store.values?['accent'], colorToHex(teal.color));
      // The field of the custom colour shows the accent, whichever control set it.
      expect(find.widgetWithText(TextField, colorToHex(teal.color)), findsOneWidget);

      await pressOn(tester, find.text(red.name(l10n)));
      expect(colorToHex(settings.accent), colorToHex(red.color));
    }, variant: desktop);

    testWidgets('takes a colour typed as #RRGGBB and refuses anything else', (tester) async {
      final settings = await openApp(tester);
      await openPage(tester, 'appearance');
      final l10n = textsOf(tester);
      final field = find.byType(TextField);

      await tester.enterText(field, '#336699');
      await tester.tap(find.text(l10n.accentApply));
      await tester.pumpAndSettle();
      expect(colorToHex(settings.accent), '#336699');

      await tester.enterText(field, 'blue');
      await tester.tap(find.text(l10n.accentApply));
      await tester.pumpAndSettle();
      expect(find.text(l10n.accentCustomError), findsOneWidget);
      expect(colorToHex(settings.accent), '#336699');

      // Enter in the field applies as the button does.
      await tester.enterText(field, '112233');
      await tester.testTextInput.receiveAction(TextInputAction.done);
      await tester.pumpAndSettle();
      expect(colorToHex(settings.accent), '#112233');
      expect(find.text(l10n.accentCustomError), findsNothing);
      expect(find.widgetWithText(TextField, '#112233'), findsOneWidget);
    }, variant: desktop);

    testWidgets('changes the language of every text at once and saves it', (tester) async {
      final store = MemorySettingsStore();
      await openApp(tester, store: store);
      await openPage(tester, 'appearance');
      final english = textsOf(tester);
      final french = lookupAppLocalizations(const Locale('fr'));
      expect(english.localeName, 'en');

      await tester.tap(find.text(languageNames['fr']!));
      await tester.pumpAndSettle();
      expect(textsOf(tester).localeName, 'fr');
      expect(find.text(french.accentTitle), findsOneWidget);
      expect(find.descendant(of: pane, matching: find.text(french.navHome)), findsOneWidget);
      expect(store.values?['language'], 'fr');
      // Material's own texts follow.
      final scaffold = tester.element(find.byType(Scaffold).first);
      expect(MaterialLocalizations.of(scaffold).cancelButtonLabel, 'Annuler');

      await pressOn(tester, find.text(languageNames['en']!), LogicalKeyboardKey.space);
      expect(textsOf(tester).localeName, 'en');
      expect(store.values?['language'], 'en');

      // "System" is the device's language: English here.
      await tester.tap(find.text(english.languageSystem).last);
      await tester.pumpAndSettle();
      expect(textsOf(tester).localeName, 'en');
      expect(store.values?['language'], AppSettings.systemLanguage);
    }, variant: desktop);

    testWidgets('System follows the language of the device, and falls back to English', (tester) async {
      await openApp(tester, deviceLanguage: const Locale('fr', 'CA'));
      expect(textsOf(tester).localeName, 'fr');

      await openApp(tester, deviceLanguage: const Locale('de', 'DE'));
      expect(textsOf(tester).localeName, 'en');
    });

    testWidgets('restores the default appearance, and keeps the language and the folded pane', (tester) async {
      final store = MemorySettingsStore({
        'themeMode': 'dark',
        'accent': '#00897B',
        'language': 'fr',
        'navCollapsed': true,
      });
      final settings = await openApp(tester, store: store);
      await openPage(tester, 'appearance');
      expect(themeOf(tester).brightness, Brightness.dark);

      await tester.tap(find.text(textsOf(tester).appearanceReset));
      await tester.pumpAndSettle();

      expect(settings.settings, const AppSettings(language: 'fr', navCollapsed: true));
      expect(themeOf(tester).brightness, Brightness.light);
      expect(textsOf(tester).localeName, 'fr');
    }, variant: desktop);
  });

  group('the About page', () {
    testWidgets('shows the name, the version and where the settings are', (tester) async {
      final store = MemorySettingsStore();
      await openApp(tester, store: store);
      await openPage(tester, 'about');
      final l10n = textsOf(tester);

      expect(find.descendant(of: page('about'), matching: find.text(l10n.appName)), findsOneWidget);
      expect(find.text(appVersion), findsOneWidget);
      expect(find.text(store.location), findsOneWidget);
    }, variant: desktop);

    test('shows the version of pubspec.yaml', () {
      final pubspec = File('pubspec.yaml').readAsStringSync();
      final version = RegExp(r'^version:\s*([^\s+]+)', multiLine: true).firstMatch(pubspec);
      expect(appVersion, version?.group(1));
    });

    testWidgets('opens the page of the licences', (tester) async {
      await openApp(tester);
      await openPage(tester, 'about');

      await tester.tap(find.text(textsOf(tester).aboutLicencesOpen));
      // The page loads the licences while a progress ring turns: no waiting for it to settle.
      await tester.pump();
      await tester.pump(const Duration(seconds: 1));
      expect(find.byType(LicensePage), findsOneWidget);
    });
  });

  testWidgets('every page fits a window as narrow as a phone, in every language', (tester) async {
    for (final language in appLanguages) {
      await openApp(tester, store: MemorySettingsStore({'language': language}), size: const Size(360, 640));
      for (final destination in destinations.reversed) {
        await tester.tap(paneItem(destination.icon));
        await tester.pumpAndSettle();
        expect(page(destination.id), findsOneWidget);
      }
    }
  });
}
