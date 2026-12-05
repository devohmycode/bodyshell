import 'package:flutter/material.dart';

import '../l10n/app_localizations.dart';

/// How Material draws the colour scheme from the accent. `fidelity` keeps the accent as it was picked;
/// `tonalSpot` is Material's own default, with quieter colours.
const DynamicSchemeVariant schemeVariant = DynamicSchemeVariant.fidelity;

/// The theme of the app in light or in dark: Material 3, every colour drawn from the accent.
ThemeData buildTheme({required Color seed, required Brightness brightness}) {
  final scheme = ColorScheme.fromSeed(seedColor: seed, brightness: brightness, dynamicSchemeVariant: schemeVariant);
  return ThemeData(
    colorScheme: scheme,
    extensions: [brightness == Brightness.dark ? StatusColors.dark : StatusColors.light],
    navigationRailTheme: NavigationRailThemeData(backgroundColor: scheme.surfaceContainerLow),
    cardTheme: CardThemeData(
      elevation: 0,
      margin: EdgeInsets.zero,
      color: scheme.surfaceContainerLow,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12),
        side: BorderSide(color: scheme.outlineVariant),
      ),
    ),
    inputDecorationTheme: const InputDecorationTheme(border: OutlineInputBorder()),
  );
}

/// Success and warning, which Material's colour scheme does not have (its `error` is the colour of danger).
/// Read them with `Theme.of(context).extension<StatusColors>()!`.
@immutable
class StatusColors extends ThemeExtension<StatusColors> {
  const StatusColors({required this.success, required this.warning});

  static const StatusColors light = StatusColors(success: Color(0xFF1B6B3A), warning: Color(0xFF8A5300));
  static const StatusColors dark = StatusColors(success: Color(0xFF7FD99A), warning: Color(0xFFFFB95C));

  final Color success;
  final Color warning;

  @override
  StatusColors copyWith({Color? success, Color? warning}) {
    return StatusColors(success: success ?? this.success, warning: warning ?? this.warning);
  }

  @override
  StatusColors lerp(StatusColors? other, double t) {
    if (other == null) return this;
    return StatusColors(
      success: Color.lerp(success, other.success, t)!,
      warning: Color.lerp(warning, other.warning, t)!,
    );
  }
}

/// A colour the Appearance page offers as an accent, and its name in the language of the app.
class AccentSwatch {
  const AccentSwatch(this.color, this.name);

  final Color color;
  final String Function(AppLocalizations l10n) name;
}

/// The accents of the Appearance page; the first one is the default (`AppSettings.defaultAccent`). Any
/// `#RRGGBB` works as an accent: the page also takes one typed by hand.
final List<AccentSwatch> accentSwatches = [
  AccentSwatch(const Color(0xFF4F5BD5), (l10n) => l10n.accentIndigo),
  AccentSwatch(const Color(0xFF1A73E8), (l10n) => l10n.accentBlue),
  AccentSwatch(const Color(0xFF00897B), (l10n) => l10n.accentTeal),
  AccentSwatch(const Color(0xFF2E7D32), (l10n) => l10n.accentGreen),
  AccentSwatch(const Color(0xFFF9A825), (l10n) => l10n.accentAmber),
  AccentSwatch(const Color(0xFFE65100), (l10n) => l10n.accentOrange),
  AccentSwatch(const Color(0xFFC62828), (l10n) => l10n.accentRed),
  AccentSwatch(const Color(0xFF7B1FA2), (l10n) => l10n.accentPurple),
];
