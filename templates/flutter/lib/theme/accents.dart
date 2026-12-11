import 'package:flutter/material.dart';

import '../l10n/app_localizations.dart';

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
