// The settings: what a first launch has, what settings.json holds, that a change is found at the next launch,
// and which folder they go to.

import 'dart:convert';
import 'dart:io';

import 'package:bodyshell/app_info.dart';
import 'package:bodyshell/settings/app_settings.dart';
import 'package:bodyshell/settings/settings_controller.dart';
import 'package:bodyshell/settings/settings_store_io.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  late Directory folder;

  setUp(() => folder = Directory.systemTemp.createTempSync('settings_test_'));
  tearDown(() => folder.deleteSync(recursive: true));

  /// What a launch with BODYSHELL_CONFIG_DIR set to the test's folder reads and writes.
  SettingsController launch() {
    final directory = settingsDirectory(environment: {configDirVariable: folder.path});
    return SettingsController(FileSettingsStore(directory));
  }

  File settingsFile() => File('${folder.path}${Platform.pathSeparator}settings.json');

  test('a first launch has the defaults and writes nothing', () {
    final settings = launch();

    expect(settings.themeMode, ThemeMode.system);
    expect(colorToHex(settings.accent), colorToHex(AppSettings.defaultAccent));
    expect(settings.language, AppSettings.systemLanguage);
    expect(settings.locale, isNull);
    expect(settings.navCollapsed, isFalse);
    expect(settings.location, settingsFile().path);
    expect(folder.listSync(), isEmpty);
  });

  test('a changed setting is found at the next launch', () {
    launch()
      ..setThemeMode(ThemeMode.dark)
      ..setAccent(const Color(0xFF00897B))
      ..setLanguage('fr')
      ..setNavCollapsed(true);

    final next = launch();
    expect(next.themeMode, ThemeMode.dark);
    expect(colorToHex(next.accent), '#00897B');
    expect(next.language, 'fr');
    expect(next.locale, const Locale('fr'));
    expect(next.navCollapsed, isTrue);
  });

  test('settings.json holds the four settings, and nothing is left beside it', () {
    launch()
      ..setThemeMode(ThemeMode.light)
      ..setAccent(const Color(0xFFC62828));

    final text = settingsFile().readAsStringSync();
    expect(jsonDecode(text), {'themeMode': 'light', 'accent': '#C62828', 'language': 'system', 'navCollapsed': false});
    expect(text, endsWith('}\n'));
    expect(folder.listSync().map((entry) => entry.uri.pathSegments.last), ['settings.json']);
  });

  test('a setting tells its listeners once, and not at all when nothing changes', () {
    final settings = launch();
    var told = 0;
    settings.addListener(() => told++);

    settings.setThemeMode(ThemeMode.dark);
    settings.setThemeMode(ThemeMode.dark);

    expect(told, 1);
  });

  test('a value the app does not know takes its default', () {
    settingsFile().writeAsStringSync(
      jsonEncode({'themeMode': 'sepia', 'accent': 'red', 'language': 'de', 'navCollapsed': 'yes', 'more': 1}),
    );

    expect(launch().settings, const AppSettings());
  });

  test('a file that is not JSON gives the defaults, and the next change replaces it', () {
    settingsFile().writeAsStringSync('{ not json');

    final settings = launch();
    expect(settings.settings, const AppSettings());

    settings.setNavCollapsed(true);
    expect(launch().navCollapsed, isTrue);
  });

  test('restoring the default appearance keeps the language and the folded pane', () {
    final settings = launch()
      ..setThemeMode(ThemeMode.dark)
      ..setAccent(const Color(0xFF2E7D32))
      ..setLanguage('fr')
      ..setNavCollapsed(true);

    settings.restoreDefaultAppearance();

    expect(launch().settings, const AppSettings(language: 'fr', navCollapsed: true));
  });

  test('a folder that cannot be written leaves the app running', () {
    // A file stands where the folder should be: nothing can be created under it.
    final blocked = '${settingsFile().path}${Platform.pathSeparator}here';
    settingsFile().writeAsStringSync('{}');
    final settings = SettingsController(FileSettingsStore(blocked));

    settings.setThemeMode(ThemeMode.dark);

    expect(settings.themeMode, ThemeMode.dark);
  });

  group('the folder of the settings', () {
    test('is the one BODYSHELL_CONFIG_DIR names', () {
      for (final system in ['windows', 'macos', 'linux']) {
        final directory = settingsDirectory(
          environment: {configDirVariable: '/elsewhere', 'APPDATA': 'A', 'HOME': 'H', 'XDG_CONFIG_HOME': 'X'},
          operatingSystem: system,
        );
        expect(directory, '/elsewhere', reason: system);
      }
    });

    test("is the app's own folder under %APPDATA% on Windows", () {
      const roaming = r'C:\Users\me\AppData\Roaming';
      expect(
        settingsDirectory(environment: {'APPDATA': roaming}, operatingSystem: 'windows'),
        [roaming, appFolder].join(r'\'),
      );
      expect(
        settingsDirectory(environment: {'USERPROFILE': r'C:\Users\me'}, operatingSystem: 'windows'),
        [roaming, appFolder].join(r'\'),
      );
    });

    test("is the app's own folder under Application Support on macOS", () {
      expect(
        settingsDirectory(environment: {'HOME': '/Users/me'}, operatingSystem: 'macos'),
        '/Users/me/Library/Application Support/$appFolder',
      );
    });

    test("is the app's own folder under XDG_CONFIG_HOME or ~/.config on Linux", () {
      expect(
        settingsDirectory(environment: {'HOME': '/home/me'}, operatingSystem: 'linux'),
        '/home/me/.config/$appFolder',
      );
      expect(
        settingsDirectory(environment: {'HOME': '/home/me', 'XDG_CONFIG_HOME': '/xdg'}, operatingSystem: 'linux'),
        '/xdg/$appFolder',
      );
    });

    test('carries the name of the package, so that two apps do not share their settings', () {
      final name = RegExp(r'^name:\s*(\S+)', multiLine: true).firstMatch(File('pubspec.yaml').readAsStringSync());
      expect(appFolder, name?.group(1));
    });
  });

  test('a colour is written #RRGGBB and read back, with or without #', () {
    expect(colorToHex(const Color(0xFF0A0B0C)), '#0A0B0C');
    expect(colorFromHex('#0a0b0c'), const Color(0xFF0A0B0C));
    expect(colorFromHex(' 0A0B0C '), const Color(0xFF0A0B0C));
    for (final refused in ['', '#12345', '#1234567', 'blue', '#GGGGGG']) {
      expect(colorFromHex(refused), isNull, reason: refused);
    }
  });
}
