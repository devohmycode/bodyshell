// A message inside the page: an icon and a border in the colour of its kind (info, success, warning, error), a
// title, a text and an optional action under it. Material has no such widget (its `MaterialBanner` needs an
// action), so the template draws it from the colour scheme and the status colours of the theme.

import 'package:flutter/material.dart';

import '../theme/app_theme.dart';

/// The kinds of [InlineAlert].
enum AlertKind { info, success, warning, error }

/// The colour and the icon of each kind of alert, in [theme].
(Color, IconData) alertLook(ThemeData theme, AlertKind kind) {
  final status = theme.extension<StatusColors>()!;
  return switch (kind) {
    AlertKind.info => (theme.colorScheme.primary, Icons.info_outline),
    AlertKind.success => (status.success, Icons.check_circle_outline),
    AlertKind.warning => (status.warning, Icons.warning_amber_outlined),
    AlertKind.error => (theme.colorScheme.error, Icons.error_outline),
  };
}

/// A message that stays in the page, unlike a toast: a title, a text and, for what can be acted on, an [action]
/// (a button). The text stays in the colours of the page; the title, the icon and the border take the colour of
/// [kind].
class InlineAlert extends StatelessWidget {
  const InlineAlert({super.key, required this.kind, required this.title, required this.text, this.action});

  final AlertKind kind;
  final String title;
  final String text;
  final Widget? action;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final (color, icon) = alertLook(theme, kind);
    return Semantics(
      container: true,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: theme.colorScheme.surface,
          border: Border.all(color: color),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 12, 12),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(padding: const EdgeInsets.only(top: 2), child: Icon(icon, color: color)),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: theme.textTheme.titleSmall?.copyWith(color: color)),
                    const SizedBox(height: 2),
                    Text(text, style: theme.textTheme.bodyMedium?.copyWith(color: theme.colorScheme.onSurface)),
                    // Under the text, so that a narrow window keeps room for both.
                    if (action != null) Padding(padding: const EdgeInsets.only(top: 4), child: action),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
