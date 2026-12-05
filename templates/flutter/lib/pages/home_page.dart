import 'package:flutter/material.dart';

import '../l10n/app_localizations.dart';
import '../widgets/app_page.dart';

/// The page that opens at launch: what the template brings, and where to go next. Replace it with your first
/// screen.
class HomePage extends StatelessWidget {
  const HomePage({super.key, required this.openPage});

  /// Opens another page of the shell by its id.
  final ValueChanged<String> openPage;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final features = [
      _Feature(icon: Icons.web_asset_outlined, title: l10n.homeShellTitle, text: l10n.homeShellText),
      _Feature(icon: Icons.palette_outlined, title: l10n.homeThemeTitle, text: l10n.homeThemeText),
      _Feature(icon: Icons.widgets_outlined, title: l10n.homeControlsTitle, text: l10n.homeControlsText),
    ];
    final steps = [l10n.homeNextStep1, l10n.homeNextStep2, l10n.homeNextStep3];

    return AppPage(
      title: l10n.homeTitle,
      lead: l10n.homeSubtitle,
      children: [
        LayoutBuilder(
          builder: (context, constraints) {
            // One card under the other in a narrow window, side by side when there is room.
            if (constraints.maxWidth < 640) {
              return Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (final feature in features) Padding(padding: const EdgeInsets.only(bottom: 12), child: feature),
                ],
              );
            }
            return IntrinsicHeight(
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (final (index, feature) in features.indexed) ...[
                    if (index > 0) const SizedBox(width: 12),
                    Expanded(child: feature),
                  ],
                ],
              ),
            );
          },
        ),
        const SizedBox(height: 20),
        Align(
          alignment: AlignmentDirectional.centerStart,
          child: FilledButton.icon(
            onPressed: () => openPage('appearance'),
            icon: const Icon(Icons.palette_outlined),
            label: Text(l10n.homeOpenAppearance),
          ),
        ),
        const SizedBox(height: 32),
        Section(
          title: l10n.homeNextTitle,
          child: Column(
            children: [
              for (final (index, step) in steps.indexed)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: CircleAvatar(radius: 14, child: Text('${index + 1}')),
                  title: Text(step),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

/// A card of the home page: an icon, a title and a line of text.
class _Feature extends StatelessWidget {
  const _Feature({required this.icon, required this.title, required this.text});

  final IconData icon;
  final String title;
  final String text;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: theme.colorScheme.primary),
            const SizedBox(height: 12),
            Text(title, style: theme.textTheme.titleMedium),
            const SizedBox(height: 6),
            Text(text, style: theme.textTheme.bodyMedium?.copyWith(color: theme.colorScheme.onSurfaceVariant)),
          ],
        ),
      ),
    );
  }
}
