import 'package:flutter/material.dart';

import '../l10n/app_localizations.dart';
import '../pages/about_page.dart';
import '../pages/appearance_page.dart';
// @bodyshell:if gallery
import '../pages/components_page.dart';
// @bodyshell:end
import '../pages/home_page.dart';

/// A page of the app and its item in the navigation pane.
class AppDestination {
  const AppDestination({
    required this.id,
    required this.icon,
    required this.selectedIcon,
    required this.label,
    required this.builder,
  });

  /// The name a page uses to open another one: `openPage('appearance')`.
  final String id;

  final IconData icon;
  final IconData selectedIcon;

  /// Its name in the navigation pane, in the language of the app.
  final String Function(AppLocalizations l10n) label;

  /// Builds the page; `openPage` opens another page by its [id].
  final Widget Function(BuildContext context, ValueChanged<String> openPage) builder;
}

/// The pages, in the order of the navigation pane. The first one opens at launch.
final List<AppDestination> destinations = [
  AppDestination(
    id: 'home',
    icon: Icons.home_outlined,
    selectedIcon: Icons.home,
    label: (l10n) => l10n.navHome,
    builder: (context, openPage) => HomePage(openPage: openPage),
  ),
  // @bodyshell:if gallery
  AppDestination(
    id: 'components',
    icon: Icons.widgets_outlined,
    selectedIcon: Icons.widgets,
    label: (l10n) => l10n.navComponents,
    builder: (context, openPage) => const ComponentsPage(),
  ),
  // @bodyshell:end
  AppDestination(
    id: 'appearance',
    icon: Icons.palette_outlined,
    selectedIcon: Icons.palette,
    label: (l10n) => l10n.navAppearance,
    builder: (context, openPage) => const AppearancePage(),
  ),
  AppDestination(
    id: 'about',
    icon: Icons.info_outline,
    selectedIcon: Icons.info,
    label: (l10n) => l10n.navAbout,
    builder: (context, openPage) => const AboutPage(),
  ),
];
