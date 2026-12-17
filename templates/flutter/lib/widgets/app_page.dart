import 'package:flutter/material.dart';

import '../settings/settings_controller.dart';

/// A page of the shell: its title, a line that introduces it, then its content in a column that scrolls and
/// stops growing at 880 pixels.
class AppPage extends StatelessWidget {
  const AppPage({super.key, required this.title, this.lead, required this.children});

  final String title;
  final String? lead;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    // Narrower margins in a narrow window (a phone's browser), where every pixel of width counts.
    final compact = SettingsScope.of(context).settings.compact;
    final margin = compact || MediaQuery.sizeOf(context).width < 640 ? 16.0 : 32.0;
    return SingleChildScrollView(
      padding: EdgeInsets.fromLTRB(margin, compact ? 14 : 28, margin, compact ? 20 : 40),
      child: Align(
        alignment: Alignment.topCenter,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 880),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Semantics(header: true, child: Text(title, style: theme.textTheme.headlineMedium)),
              if (lead != null) ...[
                const SizedBox(height: 8),
                Text(lead!, style: theme.textTheme.bodyLarge?.copyWith(color: theme.colorScheme.onSurfaceVariant)),
              ],
              SizedBox(height: compact ? 12 : 24),
              ...children,
            ],
          ),
        ),
      ),
    );
  }
}

/// A part of a page: a title, a hint under it, then a card that holds the controls.
class Section extends StatelessWidget {
  const Section({super.key, required this.title, this.hint, required this.child});

  final String title;
  final String? hint;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Semantics(header: true, child: Text(title, style: theme.textTheme.titleMedium)),
          if (hint != null) ...[
            const SizedBox(height: 4),
            Text(hint!, style: theme.textTheme.bodyMedium?.copyWith(color: theme.colorScheme.onSurfaceVariant)),
          ],
          const SizedBox(height: 12),
          Card(
            child: Padding(padding: const EdgeInsets.all(16), child: child),
          ),
        ],
      ),
    );
  }
}
