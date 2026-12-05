import 'dart:convert';

import 'package:web/web.dart' as web;

import '../app_info.dart';
import 'settings_store.dart';

/// The store of the web build: the browser's localStorage, under a key of the app's own.
SettingsStore openStore() => BrowserSettingsStore();

/// The settings as one JSON text in localStorage. A browser that refuses storage (private mode, a blocked site)
/// leaves the app running with its settings in memory.
class BrowserSettingsStore implements SettingsStore {
  static const String key = '$appFolder.settings';

  @override
  String get location => 'localStorage: $key';

  @override
  Map<String, Object?>? read() {
    try {
      final text = web.window.localStorage.getItem(key);
      final decoded = text == null ? null : jsonDecode(text);
      return decoded is Map<String, Object?> ? decoded : null;
    } catch (_) {
      return null; // storage refused, or a text that is not JSON
    }
  }

  @override
  void write(Map<String, Object?> values) {
    try {
      web.window.localStorage.setItem(key, jsonEncode(values));
    } catch (_) {
      // Storage refused or full: the settings stay in memory until the page closes.
    }
  }
}
