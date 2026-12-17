import 'package:flutter/material.dart';

import 'app_settings.dart';
import 'settings_store.dart';

/// The settings while the app runs: reads them once, tells the interface when one changes, and saves every change
/// at once, so that the next launch finds it.
class SettingsController extends ChangeNotifier {
  SettingsController(this._store) : _settings = AppSettings.fromJson(_store.read() ?? const {});

  final SettingsStore _store;
  AppSettings _settings;

  AppSettings get settings => _settings;

  /// Where the settings are saved, for the About page.
  String get location => _store.location;

  ThemeMode get themeMode => _settings.themeMode;
  Color get accent => _settings.accent;
  String get language => _settings.language;
  bool get navCollapsed => _settings.navCollapsed;

  /// The language MaterialApp takes: null follows the device.
  Locale? get locale {
    return _settings.language == AppSettings.systemLanguage ? null : Locale(_settings.language);
  }

  void setThemeMode(ThemeMode mode) => _update(_settings.copyWith(themeMode: mode));

  void setAccent(Color color) => _update(_settings.copyWith(accent: color));

  void setLanguage(String language) => _update(_settings.copyWith(language: language));

  void setNavCollapsed(bool collapsed) => _update(_settings.copyWith(navCollapsed: collapsed));

  void setCompact(bool value) => _update(_settings.copyWith(compact: value));

  void setReduceMotion(bool value) => _update(_settings.copyWith(reduceMotion: value));

  /// Keep the language and navigation choice.
  void restoreDefaultAppearance() {
    _update(AppSettings(language: language, navCollapsed: navCollapsed));
  }

  void _update(AppSettings next) {
    if (next == _settings) return;
    _settings = next;
    _store.write(next.toJson());
    notifyListeners();
  }
}

/// Gives the pages the settings: `SettingsScope.of(context)` rebuilds the widget that asks when a setting changes.
class SettingsScope extends InheritedNotifier<SettingsController> {
  const SettingsScope({super.key, required SettingsController controller, required super.child})
    : super(notifier: controller);

  static SettingsController of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<SettingsScope>();
    assert(scope != null, 'No SettingsScope above this widget: wrap the app in one, as lib/app.dart does.');
    return scope!.notifier!;
  }
}
