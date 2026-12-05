import 'app_localizations.dart';

/// The name of each language the app has, in that language; the Appearance page lists them. A language without
/// a name here shows its code.
const Map<String, String> languageNames = {'en': 'English', 'fr': 'Français'};

/// The codes of the languages the app has: one per app_<code>.arb file of this folder.
List<String> get appLanguages => [for (final locale in AppLocalizations.supportedLocales) locale.languageCode];
