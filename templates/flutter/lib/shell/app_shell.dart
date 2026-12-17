import 'dart:math' as math;
import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../l10n/app_localizations.dart';
import '../settings/settings_controller.dart';
import 'destinations.dart';

/// The picture of the app: the mark on top of the navigation pane, and the icon of the About page.
const String appIconAsset = 'assets/icons/app_icon.png';

/// Below this width the navigation pane stays folded to its icons: its labels would leave the page no room.
const double unfoldFromWidth = 640;

const double _foldedWidth = 80;
const double _unfoldedWidth = 220;

/// The window's content: the navigation pane on the left, the page it opens on the right.
class AppShell extends StatefulWidget {
  const AppShell({super.key});

  @override
  State<AppShell> createState() => _AppShellState();
}

class _AppShellState extends State<AppShell> {
  String _pageId = destinations.first.id;

  void _openPage(String id) {
    if (id != _pageId && destinations.any((destination) => destination.id == id)) {
      setState(() => _pageId = id);
    }
  }

  Future<void> _commands() async {
    var query = '';
    final id = await showDialog<String>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, update) {
          final l10n = AppLocalizations.of(context);
          final matches = destinations.where((page) => page.label(l10n).toLowerCase().contains(query));
          return SimpleDialog(
            title: TextField(
              autofocus: true,
              decoration: InputDecoration(labelText: l10n.commandsTitle),
              onChanged: (value) => update(() => query = value.trim().toLowerCase()),
              onSubmitted: (_) {
                if (matches.isNotEmpty) Navigator.pop(context, matches.first.id);
              },
            ),
            children: [
              for (final page in matches)
                ListTile(
                  leading: Icon(page.icon),
                  title: Text(page.label(l10n)),
                  onTap: () => Navigator.pop(context, page.id),
                ),
            ],
          );
        },
      ),
    );
    if (mounted && id != null) _openPage(id);
  }

  @override
  Widget build(BuildContext context) {
    return CallbackShortcuts(
      bindings: {const SingleActivator(LogicalKeyboardKey.keyK, control: true): _commands},
      child: Focus(autofocus: true, skipTraversal: true, child: _scaffold(context)),
    );
  }

  Widget _scaffold(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final settings = SettingsScope.of(context);
    final index = math.max(0, destinations.indexWhere((destination) => destination.id == _pageId));
    final page = destinations[index];

    return Scaffold(
      body: LayoutBuilder(
        builder: (context, constraints) {
          final canUnfold = constraints.maxWidth >= unfoldFromWidth;
          final unfolded = canUnfold && !settings.navCollapsed;
          // Folded, the pane shows icons only: each one says its name in a tooltip.
          Widget paneIcon(IconData icon, String label) {
            return unfolded ? Icon(icon) : Tooltip(message: label, child: Icon(icon));
          }

          return Row(
            // The page takes the whole height: a short one starts at the top of the window.
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              // Tab goes through the whole pane before it enters the page.
              FocusTraversalGroup(
                child: NavigationRail(
                  extended: unfolded,
                  minWidth: _foldedWidth,
                  minExtendedWidth: _unfoldedWidth,
                  scrollable: true,
                  selectedIndex: index,
                  onDestinationSelected: (selected) => _openPage(destinations[selected].id),
                  leading: _PaneHeader(name: l10n.appName),
                  trailing: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      IconButton(icon: const Icon(Icons.search), tooltip: l10n.commandsTitle, onPressed: _commands),
                      if (canUnfold)
                        _FoldButton(
                          unfolded: unfolded,
                          tooltip: unfolded ? l10n.navFold : l10n.navUnfold,
                          onPressed: () => settings.setNavCollapsed(unfolded),
                        ),
                    ],
                  ),
                  trailingAtBottom: true,
                  destinations: [
                    for (final destination in destinations)
                      NavigationRailDestination(
                        icon: paneIcon(destination.icon, destination.label(l10n)),
                        selectedIcon: paneIcon(destination.selectedIcon, destination.label(l10n)),
                        label: Text(destination.label(l10n)),
                      ),
                  ],
                ),
              ),
              const VerticalDivider(width: 1, thickness: 1),
              Expanded(
                child: FocusTraversalGroup(
                  child: TweenAnimationBuilder<double>(
                    key: ValueKey(page.id),
                    tween: Tween(begin: 0.65, end: 1),
                    duration: settings.settings.reduceMotion || MediaQuery.disableAnimationsOf(context)
                        ? Duration.zero
                        : const Duration(milliseconds: 140),
                    builder: (_, opacity, child) => Opacity(opacity: opacity, child: child),
                    child: page.builder(context, _openPage),
                  ),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

/// The top of the navigation pane: the app's mark, and its name beside it while the pane is unfolded.
class _PaneHeader extends StatelessWidget {
  const _PaneHeader({required this.name});

  final String name;

  @override
  Widget build(BuildContext context) {
    final style = Theme.of(context).textTheme.titleMedium;
    final unfolding = NavigationRail.extendedAnimation(context);
    return Semantics(
      label: name,
      child: ExcludeSemantics(
        child: AnimatedBuilder(
          animation: unfolding,
          builder: (context, _) {
            return SizedBox(
              width: lerpDouble(_foldedWidth, _unfoldedWidth, unfolding.value),
              height: 40,
              child: Row(
                children: [
                  const SizedBox(width: (_foldedWidth - 32) / 2),
                  Image.asset(appIconAsset, width: 32, height: 32),
                  if (unfolding.value > 0)
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        child: Opacity(
                          opacity: unfolding.value,
                          child: Text(name, maxLines: 1, softWrap: false, overflow: TextOverflow.fade, style: style),
                        ),
                      ),
                    ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

/// The bottom of the navigation pane: the button that folds it to its icons, or unfolds it.
class _FoldButton extends StatelessWidget {
  const _FoldButton({required this.unfolded, required this.tooltip, required this.onPressed});

  final bool unfolded;
  final String tooltip;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    final unfolding = NavigationRail.extendedAnimation(context);
    return AnimatedBuilder(
      animation: unfolding,
      builder: (context, child) {
        return SizedBox(
          width: lerpDouble(_foldedWidth, _unfoldedWidth, unfolding.value),
          height: 64,
          child: Align(alignment: Alignment.centerLeft, child: child),
        );
      },
      child: Padding(
        padding: const EdgeInsets.only(left: (_foldedWidth - 48) / 2),
        child: SizedBox.square(
          dimension: 48,
          child: Center(
            child: IconButton(
              icon: Icon(unfolded ? Icons.menu_open : Icons.menu),
              tooltip: tooltip,
              onPressed: onPressed,
            ),
          ),
        ),
      ),
    );
  }
}
