import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../app_info.dart';
import '../l10n/app_localizations.dart';
import '../settings/settings_controller.dart';
import '../shell/app_shell.dart';
import '../widgets/app_page.dart';

/// The About page: the app, its version, what it runs on, where its settings are, and its licences.
class AboutPage extends StatelessWidget {
  const AboutPage({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final muted = theme.textTheme.bodyMedium?.copyWith(color: theme.colorScheme.onSurfaceVariant);

    return AppPage(
      title: l10n.navAbout,
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Image.asset(appIconAsset, width: 56, height: 56, excludeFromSemantics: true),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(l10n.appName, style: theme.textTheme.titleLarge),
                      Text(l10n.appTagline, style: muted),
                      const SizedBox(height: 12),
                      Text(l10n.aboutText),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Column(
              children: [
                _Fact(label: l10n.aboutVersion, value: appVersion),
                _Fact(label: l10n.aboutRuntime, value: _runtime()),
                _Fact(label: l10n.aboutSystem, value: _system()),
                _Fact(label: l10n.aboutSettings, value: SettingsScope.of(context).location),
              ],
            ),
          ),
        ),
        const SizedBox(height: 24),
        Semantics(header: true, child: Text(l10n.aboutLicences, style: theme.textTheme.titleMedium)),
        const SizedBox(height: 4),
        Text(l10n.aboutLicencesHint, style: muted),
        const SizedBox(height: 12),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: OutlinedButton.icon(
            // Material's own page: the licences Flutter gathered from every package the app ships.
            onPressed: () => showLicensePage(
              context: context,
              applicationName: l10n.appName,
              applicationVersion: appVersion,
              applicationIcon: Padding(
                padding: const EdgeInsets.all(8),
                child: Image.asset(appIconAsset, width: 48, height: 48, excludeFromSemantics: true),
              ),
            ),
            icon: const Icon(Icons.description_outlined),
            label: Text(l10n.aboutLicencesOpen),
          ),
        ),
      ],
    );
  }

  /// The Flutter and Dart versions the app was built with; `flutter run` and `flutter build` record them.
  static String _runtime() {
    const version = FlutterVersion.version;
    const dart = FlutterVersion.dartVersion;
    const flutter = version == null ? 'Flutter' : 'Flutter $version';
    return dart == null ? flutter : '$flutter, Dart $dart';
  }

  static String _system() {
    if (kIsWeb) return 'Web';
    return switch (defaultTargetPlatform) {
      TargetPlatform.windows => 'Windows',
      TargetPlatform.macOS => 'macOS',
      TargetPlatform.linux => 'Linux',
      final other => other.name,
    };
  }
}

/// A line of the About page: what it is about, then its value, which can be selected and copied.
class _Fact extends StatelessWidget {
  const _Fact({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(width: 140, child: Text(label, style: theme.textTheme.titleSmall)),
          const SizedBox(width: 16),
          Expanded(child: SelectableText(value, style: theme.textTheme.bodyMedium)),
        ],
      ),
    );
  }
}
