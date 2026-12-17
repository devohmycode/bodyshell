import 'package:flutter/material.dart';

import 'l10n/app_localizations.dart';
import 'settings/settings_controller.dart';
import 'shell/app_shell.dart';
import 'theme/app_theme.dart';

/// The app: Material 3 in the theme, the accent colour and the language of the settings, around the shell.
class App extends StatelessWidget {
  const App({super.key, required this.settings});

  final SettingsController settings;

  @override
  Widget build(BuildContext context) {
    return SettingsScope(
      controller: settings,
      child: ListenableBuilder(
        listenable: settings,
        builder: (context, _) {
          return MaterialApp(
            onGenerateTitle: (context) => AppLocalizations.of(context).appName,
            theme: buildTheme(seed: settings.accent, brightness: Brightness.light),
            darkTheme: buildTheme(seed: settings.accent, brightness: Brightness.dark),
            themeMode: settings.themeMode,
            themeAnimationDuration: settings.settings.reduceMotion || MediaQuery.disableAnimationsOf(context)
                ? Duration.zero
                : kThemeAnimationDuration,
            // null follows the device; a language the app does not have falls back to English.
            locale: settings.locale,
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            home: const AppShell(),
          );
        },
      ),
    );
  }
}
