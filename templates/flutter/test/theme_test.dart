// The colours: the default accent has the written scheme of AppColors (docs/tokens.md lists its pairs), and Material
// draws any other one from the accent while the app runs. This test builds the theme of every accent the Appearance
// page offers, in light and in dark, and checks that each text stays readable on what it stands on (4.5:1, the WCAG
// AA contrast).

import 'dart:math' as math;

import 'package:bodyshell/settings/app_settings.dart';
import 'package:bodyshell/theme/accents.dart';
import 'package:bodyshell/theme/app_theme.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

/// The WCAG contrast of two opaque colours.
double contrast(Color a, Color b) {
  final lighter = math.max(a.computeLuminance(), b.computeLuminance());
  final darker = math.min(a.computeLuminance(), b.computeLuminance());
  return (lighter + 0.05) / (darker + 0.05);
}

void main() {
  // The swatches, and a few accents someone could type: pure and very light or dark colours.
  final accents = [
    ...accentSwatches.map((swatch) => swatch.color),
    const Color(0xFF000000),
    const Color(0xFFFFFFFF),
    const Color(0xFFFFFF00),
    const Color(0xFF00FFFF),
    const Color(0xFFFF00FF),
  ];

  for (final brightness in Brightness.values) {
    test('every text is readable in ${brightness.name}, whatever the accent', () {
      for (final accent in accents) {
        final theme = buildTheme(seed: accent, brightness: brightness);
        final scheme = theme.colorScheme;
        final status = theme.extension<StatusColors>()!;
        final pairs = {
          'onSurface on surface': (scheme.onSurface, scheme.surface),
          'onSurface on surfaceContainerLow': (scheme.onSurface, scheme.surfaceContainerLow),
          'onSurfaceVariant on surface': (scheme.onSurfaceVariant, scheme.surface),
          'onSurfaceVariant on surfaceContainerLow': (scheme.onSurfaceVariant, scheme.surfaceContainerLow),
          'primary on surface': (scheme.primary, scheme.surface),
          'primary on surfaceContainerLow': (scheme.primary, scheme.surfaceContainerLow),
          'onPrimary on primary': (scheme.onPrimary, scheme.primary),
          'onSecondaryContainer on secondaryContainer': (scheme.onSecondaryContainer, scheme.secondaryContainer),
          'error on surface': (scheme.error, scheme.surface),
          'error on surfaceContainerLow': (scheme.error, scheme.surfaceContainerLow),
          'onError on error': (scheme.onError, scheme.error),
          'success on surface': (status.success, scheme.surface),
          'success on surfaceContainerLow': (status.success, scheme.surfaceContainerLow),
          'warning on surface': (status.warning, scheme.surface),
          'warning on surfaceContainerLow': (status.warning, scheme.surfaceContainerLow),
          // The text of the success and warning badges of the gallery.
          'surface on success': (scheme.surface, status.success),
          'surface on warning': (scheme.surface, status.warning),
        };
        for (final MapEntry(key: name, value: (text, ground)) in pairs.entries) {
          expect(
            contrast(text, ground),
            greaterThanOrEqualTo(4.5),
            reason: '$name, accent ${colorToHex(accent)}, ${brightness.name}',
          );
        }
      }
    });
  }

  test('the first swatch is the accent of a first launch', () {
    expect(colorToHex(accentSwatches.first.color), colorToHex(AppSettings.defaultAccent));
  });

  test('the default accent takes the written scheme, any other one the scheme Material draws', () {
    for (final brightness in Brightness.values) {
      final written = brightness == Brightness.dark ? AppColors.dark : AppColors.light;
      expect(buildTheme(seed: AppSettings.defaultAccent, brightness: brightness).colorScheme, written);
      final teal = accentSwatches[2].color;
      expect(
        buildTheme(seed: teal, brightness: brightness).colorScheme,
        ColorScheme.fromSeed(seedColor: teal, brightness: brightness, dynamicSchemeVariant: schemeVariant),
      );
    }
  });

  test('the theme is Material 3, in the brightness asked for, with the status colours', () {
    for (final brightness in Brightness.values) {
      final theme = buildTheme(seed: AppSettings.defaultAccent, brightness: brightness);
      expect(theme.useMaterial3, isTrue);
      expect(theme.colorScheme.brightness, brightness);
      expect(theme.extension<StatusColors>(), isNotNull);
    }
  });
}
