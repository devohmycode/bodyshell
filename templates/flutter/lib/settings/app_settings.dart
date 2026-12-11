import 'package:flutter/material.dart';

import '../l10n/languages.dart';
import '../theme/app_theme.dart';

/// What the app keeps between launches: the theme, the accent colour, the language and the folded pane.
@immutable
class AppSettings {
  const AppSettings({
    this.themeMode = ThemeMode.system,
    this.accent = defaultAccent,
    this.language = systemLanguage,
    this.navCollapsed = false,
  });

  /// What settings.json holds. A missing value, or one the app does not know, takes its default.
  factory AppSettings.fromJson(Map<String, Object?> json) {
    final language = json['language'];
    final accent = json['accent'];
    return AppSettings(
      themeMode: ThemeMode.values.asNameMap()[json['themeMode']] ?? ThemeMode.system,
      accent: (accent is String ? colorFromHex(accent) : null) ?? defaultAccent,
      language: language is String && appLanguages.contains(language) ? language : systemLanguage,
      navCollapsed: json['navCollapsed'] == true,
    );
  }

  /// The accent of a first launch: the first swatch of the Appearance page.
  static const Color defaultAccent = AppColors.seed;

  /// The `language` that follows the device.
  static const String systemLanguage = 'system';

  /// Light, dark, or what the device asks for.
  final ThemeMode themeMode;

  /// The colour the whole colour scheme is drawn from.
  final Color accent;

  /// [systemLanguage], or the code of a language the app has ("en", "fr").
  final String language;

  /// Whether the navigation pane is folded to its icons.
  final bool navCollapsed;

  AppSettings copyWith({ThemeMode? themeMode, Color? accent, String? language, bool? navCollapsed}) {
    return AppSettings(
      themeMode: themeMode ?? this.themeMode,
      accent: accent ?? this.accent,
      language: language ?? this.language,
      navCollapsed: navCollapsed ?? this.navCollapsed,
    );
  }

  Map<String, Object?> toJson() => {
    'themeMode': themeMode.name,
    'accent': colorToHex(accent),
    'language': language,
    'navCollapsed': navCollapsed,
  };

  @override
  bool operator ==(Object other) {
    return other is AppSettings &&
        other.themeMode == themeMode &&
        other.accent.toARGB32() == accent.toARGB32() &&
        other.language == language &&
        other.navCollapsed == navCollapsed;
  }

  @override
  int get hashCode => Object.hash(themeMode, accent.toARGB32(), language, navCollapsed);
}

/// A colour as settings.json writes it: `#RRGGBB`.
String colorToHex(Color color) {
  return '#${(color.toARGB32() & 0xFFFFFF).toRadixString(16).padLeft(6, '0').toUpperCase()}';
}

/// The colour that `#RRGGBB` (or `RRGGBB`) names, or null when the text is not one.
Color? colorFromHex(String text) {
  final match = RegExp(r'^#?([0-9a-fA-F]{6})$').firstMatch(text.trim());
  return match == null ? null : Color(0xFF000000 | int.parse(match.group(1)!, radix: 16));
}
