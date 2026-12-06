import 'package:flutter/material.dart';

import '../l10n/app_localizations.dart';
import '../settings/app_settings.dart';

/// How Material draws the colour scheme from the accent. `fidelity` keeps the accent as it was picked;
/// `tonalSpot` is Material's own default, with quieter colours.
const DynamicSchemeVariant schemeVariant = DynamicSchemeVariant.fidelity;

/// The theme of the app in light or in dark: Material 3. The default accent takes the scheme of [AppColors];
/// Material draws any other one from its accent.
ThemeData buildTheme({required Color seed, required Brightness brightness}) {
  final dark = brightness == Brightness.dark;
  final scheme = seed == AppSettings.defaultAccent
      ? (dark ? AppColors.dark : AppColors.light)
      : ColorScheme.fromSeed(seedColor: seed, brightness: brightness, dynamicSchemeVariant: schemeVariant);
  return ThemeData(
    colorScheme: scheme,
    extensions: [dark ? StatusColors.dark : StatusColors.light],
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

/// The colour scheme of the default accent ([AppSettings.defaultAccent]), in light and in dark: the one
/// `ColorScheme.fromSeed` draws from it with [schemeVariant], written out so that each colour can be changed here
/// and its contrast checked (`docs/tokens.md`). Material draws the scheme of any other accent itself.
abstract final class AppColors {
  static const ColorScheme light = ColorScheme(
    brightness: Brightness.light,
    primary: Color(0xFF3541BB),
    onPrimary: Color(0xFFFFFFFF),
    primaryContainer: Color(0xFF4F5BD5),
    onPrimaryContainer: Color(0xFFE7E7FF),
    primaryFixed: Color(0xFFE0E0FF),
    primaryFixedDim: Color(0xFFBDC2FF),
    onPrimaryFixed: Color(0xFF000668),
    onPrimaryFixedVariant: Color(0xFF2935B2),
    secondary: Color(0xFF565B8A),
    onSecondary: Color(0xFFFFFFFF),
    secondaryContainer: Color(0xFFC4C8FE),
    onSecondaryContainer: Color(0xFF4E5281),
    secondaryFixed: Color(0xFFE0E0FF),
    secondaryFixedDim: Color(0xFFBFC3F8),
    onSecondaryFixed: Color(0xFF121743),
    onSecondaryFixedVariant: Color(0xFF3F4371),
    tertiary: Color(0xFF813E00),
    onTertiary: Color(0xFFFFFFFF),
    tertiaryContainer: Color(0xFFA65100),
    onTertiaryContainer: Color(0xFFFFE4D4),
    tertiaryFixed: Color(0xFFFFDCC7),
    tertiaryFixedDim: Color(0xFFFFB787),
    onTertiaryFixed: Color(0xFF311300),
    onTertiaryFixedVariant: Color(0xFF723600),
    error: Color(0xFFBA1A1A),
    onError: Color(0xFFFFFFFF),
    errorContainer: Color(0xFFFFDAD6),
    onErrorContainer: Color(0xFF93000A),
    surface: Color(0xFFFBF8FF),
    onSurface: Color(0xFF1B1B22),
    surfaceDim: Color(0xFFDBD9E3),
    surfaceBright: Color(0xFFFBF8FF),
    surfaceContainerLowest: Color(0xFFFFFFFF),
    surfaceContainerLow: Color(0xFFF5F2FD),
    surfaceContainer: Color(0xFFEFECF7),
    surfaceContainerHigh: Color(0xFFE9E7F2),
    surfaceContainerHighest: Color(0xFFE3E1EC),
    onSurfaceVariant: Color(0xFF454654),
    outline: Color(0xFF767685),
    outlineVariant: Color(0xFFC6C5D6),
    shadow: Color(0xFF000000),
    scrim: Color(0xFF000000),
    inverseSurface: Color(0xFF303038),
    onInverseSurface: Color(0xFFF2EFFA),
    inversePrimary: Color(0xFFBDC2FF),
    surfaceTint: Color(0xFF3541BB),
  );

  static const ColorScheme dark = ColorScheme(
    brightness: Brightness.dark,
    primary: Color(0xFFBDC2FF),
    onPrimary: Color(0xFF07159D),
    primaryContainer: Color(0xFF4F5BD5),
    onPrimaryContainer: Color(0xFFE7E7FF),
    primaryFixed: Color(0xFFE0E0FF),
    primaryFixedDim: Color(0xFFBDC2FF),
    onPrimaryFixed: Color(0xFF000668),
    onPrimaryFixedVariant: Color(0xFF2935B2),
    secondary: Color(0xFFBFC3F8),
    onSecondary: Color(0xFF282C59),
    secondaryContainer: Color(0xFF3F4371),
    onSecondaryContainer: Color(0xFFADB1E6),
    secondaryFixed: Color(0xFFE0E0FF),
    secondaryFixedDim: Color(0xFFBFC3F8),
    onSecondaryFixed: Color(0xFF121743),
    onSecondaryFixedVariant: Color(0xFF3F4371),
    tertiary: Color(0xFFFFB787),
    onTertiary: Color(0xFF512400),
    tertiaryContainer: Color(0xFFA65100),
    onTertiaryContainer: Color(0xFFFFE4D4),
    tertiaryFixed: Color(0xFFFFDCC7),
    tertiaryFixedDim: Color(0xFFFFB787),
    onTertiaryFixed: Color(0xFF311300),
    onTertiaryFixedVariant: Color(0xFF723600),
    error: Color(0xFFFFB4AB),
    onError: Color(0xFF690005),
    errorContainer: Color(0xFF93000A),
    onErrorContainer: Color(0xFFFFDAD6),
    surface: Color(0xFF12131A),
    onSurface: Color(0xFFE3E1EC),
    surfaceDim: Color(0xFF12131A),
    surfaceBright: Color(0xFF383841),
    surfaceContainerLowest: Color(0xFF0D0E15),
    surfaceContainerLow: Color(0xFF1B1B22),
    surfaceContainer: Color(0xFF1F1F27),
    surfaceContainerHigh: Color(0xFF292931),
    surfaceContainerHighest: Color(0xFF34343C),
    onSurfaceVariant: Color(0xFFC6C5D6),
    outline: Color(0xFF908F9F),
    outlineVariant: Color(0xFF454654),
    shadow: Color(0xFF000000),
    scrim: Color(0xFF000000),
    inverseSurface: Color(0xFFE3E1EC),
    onInverseSurface: Color(0xFF303038),
    inversePrimary: Color(0xFF4450CA),
    surfaceTint: Color(0xFFBDC2FF),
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
