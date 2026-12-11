# Bodyshell

Notes for coding agents working on this app. It was started from the `flutter` template of create-bodyshell.
[README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
flutter pub get                # the packages, and lib/l10n/app_localizations*.dart from the .arb files
flutter run -d windows         # build and open it (or -d macos, -d linux, -d chrome)
flutter gen-l10n               # after a change to lib/l10n/*.arb
flutter analyze                # the lints of analysis_options.yaml: any issue, a hint included, fails
flutter test                   # settings, texts, contrast, the window driven by mouse and keyboard
npx create-bodyshell verify    # after every change: the three checks above, in that order
```

`verify` runs `flutter gen-l10n`, `flutter analyze` and `flutter test`, as `bodyshell.json` lists them. A change is
done when it passes; `--json` gives its result to a program. Flutter 3.41.6 or newer is needed (it brings
Dart 3.11.4).

## Where things are

- The app (Material 3, theme, language): `lib/app.dart`. The window's content, with the navigation pane:
  `lib/shell/app_shell.dart`.
- Pages: `lib/pages/`, listed in `lib/shell/destinations.dart`. Each one returns an `AppPage`
  (`lib/widgets/app_page.dart`).
- Every text, in English and French: `lib/l10n/app_en.arb` (the reference) and `lib/l10n/app_fr.arb`.
  `lib/l10n/app_localizations*.dart` is generated: never edit it.
- Theme: `lib/theme/app_theme.dart` (`buildTheme`, `AppColors`, `StatusColors`); the accents of the Appearance page:
  `lib/theme/accents.dart` (`accentSwatches`). `docs/tokens.md` lists each colour of the default accent with its role
  and the pairs that must stay readable; `tokens.json` holds the same for tools.
- Settings: `lib/settings/` (`settings.json` in the app's folder, or in `BODYSHELL_CONFIG_DIR`; `localStorage` on the
  web).
- Tests: `test/`. `test/support.dart` opens the app in a test and presses a key on a control.
<!-- @bodyshell:if gallery -->
- The Components page, which shows the 24 base components in the theme: `lib/pages/components_page.dart`. The
  components the template writes (confirm dialog, toast, alert, empty state, tooltip on focus, table, keyboard
  selection): `lib/widgets/`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows is a key of both `.arb` files, read with `AppLocalizations.of(context)`; never a
   literal. Run `flutter gen-l10n` after adding one.
2. Colours come from `Theme.of(context).colorScheme`, or from `StatusColors` for success and warning, so that they
   follow the theme and the accent; never a written colour outside `lib/theme/app_theme.dart`.
3. A control works with the keyboard as with the mouse: use Material's widgets, and cover a new page with a widget
   test (`pressOn` in `test/support.dart`).
4. A new setting goes through `AppSettings` and `SettingsController`, which save it. No plugin without need: the app
   has none, which is why it builds on Windows without Developer Mode.
5. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
6. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme).
- The appearance settings: [Appearance settings](README.md#appearance-settings).
- A language: [Languages](README.md#languages).
- The app's name: [Renaming the app](README.md#renaming-the-app).
<!-- @bodyshell:if !gallery -->
- The component gallery, or one of the components it brings, which this project left out:
  `npx create-bodyshell add gallery`, `npx create-bodyshell add toast` (or `confirm-dialog`, `alert`, `empty-state`,
  `tooltip`, `table`, `list`, `tabs`).
<!-- @bodyshell:end -->
