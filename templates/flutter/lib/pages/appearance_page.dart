import 'package:flutter/material.dart';

import '../l10n/app_localizations.dart';
import '../l10n/languages.dart';
import '../settings/app_settings.dart';
import '../settings/settings_controller.dart';
import '../theme/accents.dart';
import '../widgets/app_page.dart';

/// The Appearance page: the theme, the accent colour and the language. Each choice applies at once and is saved.
class AppearancePage extends StatefulWidget {
  const AppearancePage({super.key});

  @override
  State<AppearancePage> createState() => _AppearancePageState();
}

class _AppearancePageState extends State<AppearancePage> {
  final TextEditingController _hex = TextEditingController();
  SettingsController? _settings;
  String? _shownAccent;
  bool _hexRefused = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final settings = SettingsScope.of(context);
    if (settings != _settings) {
      _settings?.removeListener(_showAccent);
      _settings = settings..addListener(_showAccent);
      _showAccent();
    }
  }

  @override
  void dispose() {
    _settings?.removeListener(_showAccent);
    _hex.dispose();
    super.dispose();
  }

  /// The field of the custom colour follows the accent, whichever control changed it.
  void _showAccent() {
    final accent = colorToHex(_settings!.accent);
    if (accent == _shownAccent) return;
    _shownAccent = accent;
    _hex.text = accent;
    _hexRefused = false;
  }

  void _applyHex() {
    final color = colorFromHex(_hex.text);
    setState(() => _hexRefused = color == null);
    if (color != null) _settings!.setAccent(color);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final settings = SettingsScope.of(context);

    return AppPage(
      title: l10n.navAppearance,
      children: [
        Section(
          title: l10n.themeModeTitle,
          child: Align(
            alignment: AlignmentDirectional.centerStart,
            child: SegmentedButton<ThemeMode>(
              segments: [
                ButtonSegment(
                  value: ThemeMode.system,
                  icon: const Icon(Icons.brightness_auto_outlined),
                  label: Text(l10n.themeModeSystem),
                ),
                ButtonSegment(
                  value: ThemeMode.light,
                  icon: const Icon(Icons.light_mode_outlined),
                  label: Text(l10n.themeModeLight),
                ),
                ButtonSegment(
                  value: ThemeMode.dark,
                  icon: const Icon(Icons.dark_mode_outlined),
                  label: Text(l10n.themeModeDark),
                ),
              ],
              selected: {settings.themeMode},
              onSelectionChanged: (selection) => settings.setThemeMode(selection.first),
            ),
          ),
        ),
        Section(
          title: l10n.accentTitle,
          hint: l10n.accentHint,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  for (final swatch in accentSwatches)
                    ChoiceChip(
                      avatar: CircleAvatar(backgroundColor: swatch.color),
                      label: Text(swatch.name(l10n)),
                      showCheckmark: false,
                      selected: swatch.color.toARGB32() == settings.accent.toARGB32(),
                      onSelected: (_) => settings.setAccent(swatch.color),
                    ),
                ],
              ),
              const SizedBox(height: 20),
              // The button goes under the field when the window leaves no room beside it.
              Wrap(
                spacing: 12,
                runSpacing: 4,
                children: [
                  SizedBox(
                    width: 220,
                    child: TextField(
                      controller: _hex,
                      autocorrect: false,
                      enableSuggestions: false,
                      decoration: InputDecoration(
                        labelText: l10n.accentCustom,
                        hintText: '#RRGGBB',
                        errorText: _hexRefused ? l10n.accentCustomError : null,
                      ),
                      onSubmitted: (_) => _applyHex(),
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.only(top: 8),
                    child: FilledButton.tonal(onPressed: _applyHex, child: Text(l10n.accentApply)),
                  ),
                ],
              ),
            ],
          ),
        ),
        Section(
          title: l10n.languageTitle,
          hint: l10n.languageHint,
          child: Align(
            alignment: AlignmentDirectional.centerStart,
            child: SegmentedButton<String>(
              segments: [
                ButtonSegment(value: AppSettings.systemLanguage, label: Text(l10n.languageSystem)),
                for (final code in appLanguages) ButtonSegment(value: code, label: Text(languageNames[code] ?? code)),
              ],
              selected: {settings.language},
              onSelectionChanged: (selection) => settings.setLanguage(selection.first),
            ),
          ),
        ),
        SwitchListTile(
          title: Text(l10n.compactSpacing),
          value: settings.settings.compact,
          onChanged: settings.setCompact,
        ),
        SwitchListTile(
          title: Text(l10n.reduceMotion),
          value: settings.settings.reduceMotion,
          onChanged: settings.setReduceMotion,
        ),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: OutlinedButton.icon(
            onPressed: settings.restoreDefaultAppearance,
            icon: const Icon(Icons.restart_alt),
            label: Text(l10n.appearanceReset),
          ),
        ),
      ],
    );
  }
}
