# Bodyshell

A Flutter app for Windows, macOS, Linux and the web, with Material 3: a window with a navigation pane that folds to
its icons, a light or dark theme, an accent colour the whole colour scheme is drawn from, settings kept between
launches, English and French. Started from the `flutter` template of
[create-bodyshell](https://github.com/devohmycode/bodyshell).

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack flutter --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | navigation pane, Home, Appearance and About pages, theme, accent colour, settings, English and French (always there) |
| `gallery` | the Components page, which shows the 24 base components in the theme: Material's widgets, and the few the template writes (confirm dialog, toast, alert, empty state, tooltip on focus, table) |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

<!-- @bodyshell:if !gallery -->
The components the template writes also come on their own, without the gallery: `npx create-bodyshell add
confirm-dialog`, or `toast`, `alert`, `empty-state`, `tooltip`, `table`, `list`, `tabs`. The other base components
are Material's widgets, already in the project.

<!-- @bodyshell:end -->
## Getting started

You need Flutter 3.41.6 or newer (it brings Dart 3.11.4) and, for each system you build for, what `flutter doctor`
asks: on Windows, Visual Studio 2022 or its Build Tools with the "Desktop development with C++" workload; on Linux,
clang, CMake, Ninja, pkg-config and the GTK 3 development files; on macOS, Xcode; for the web, Chrome.

```bash
flutter pub get            # the packages, and the texts (lib/l10n/app_localizations*.dart)
flutter run -d windows     # or -d macos, -d linux, -d chrome
flutter test               # settings, texts, colours, the window driven by mouse and keyboard
flutter build windows      # build\windows\x64\runner\Release\bodyshell.exe, with the files beside it
flutter build web          # build/web, for any web server
```

The app uses no plugin, so building it on Windows needs no Developer Mode. The template was built and run on
Windows 11, and built for the web and run in a Chromium browser. Its `macos/` and `linux/` folders are what
`flutter create` writes, with the app's name and icon: they were not built.

The web build loads its engine (CanvasKit) from `www.gstatic.com` and the Roboto font from `fonts.gstatic.com`.
`flutter build web --no-web-resources-cdn` makes it load the CanvasKit that `build/web` already holds; the font is
still fetched.

## What is inside

| Part | Where |
| --- | --- |
| The app: Material 3, theme, language | `lib/app.dart`, started by `lib/main.dart` |
| Window content: navigation pane, the page on screen | `lib/shell/app_shell.dart` |
| The list of pages | `lib/shell/destinations.dart` |
| Pages: Home, Appearance, About | `lib/pages/` |
| Theme, status colours | `lib/theme/app_theme.dart` |
| The accents of the Appearance page | `lib/theme/accents.dart` |
| Settings and where they are saved | `lib/settings/` |
| Texts and languages | `lib/l10n/` (`app_en.arb`, `app_fr.arb`, `languages.dart`), `l10n.yaml` |
| Shared layout: a page, a section | `lib/widgets/app_page.dart` |
| Settings folder, version | `lib/app_info.dart` |
| Tests | `test/` |
| The window on each system, the web page | `windows/`, `macos/`, `linux/`, `web/` |

<!-- @bodyshell:if gallery -->
The Components page is `lib/pages/components_page.dart`. It shows the 24 base components that every windowed
bodyshell template has, under the same names: button, text-field, textarea, checkbox, switch, radio-group, select,
slider, tabs, list, table, dialog, confirm-dialog, dropdown-menu, tooltip, progress-bar, spinner, toast, alert, badge,
empty-state, card, separator and collapsible. In the template, each one's block is marked
`@bodyshell-example <name>`, so that create-bodyshell finds where the gallery shows it.

Most of them are Material's widgets, dressed by the theme. Where Material has none, or lacks a behaviour, the
template writes it in `lib/widgets/`, each with its test:

| Component | Where |
| --- | --- |
| confirm-dialog | `showConfirmDialog`, `confirm_dialog.dart` |
| toast | `showToast`, `toast.dart`: a `SnackBar` that stays while the pointer is on it |
| alert | `InlineAlert`, `inline_alert.dart` |
| empty-state | `EmptyState`, `empty_state.dart` |
| tooltip | `FocusTooltip`, `focus_tooltip.dart`: a `Tooltip` that also shows on keyboard focus, and hides with Escape |
| table | `ScrollingTable`, `scrolling_table.dart`: two `DataTable`s, so that the header stays while the rows scroll |
| list, tabs, table | `KeyboardSelection`, `keyboard_selection.dart`: one tab stop, the arrows (which keep the focus inside), Home, End and the first letters |

The same components install one by one into any Flutter app on Dart 3.11 or newer, with
`npx create-bodyshell add <component> --stack flutter` at the root of its package; see
[Installing a flutter component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-flutter-component).

`test/components_page_test.dart` drives each component of the page with the mouse and the keyboard. What the page
does not do:

- The select (`DropdownMenu`) does not go to a choice when its first letters are typed: Material's select-only menu
  has no type-ahead.
- A screen reader reads the table's header and its rows as two tables, the price of a header that stays in sight.
- In the list, a single click selects only once the time of a double click has passed (300 ms), as for any Flutter
  widget that takes both.

<!-- @bodyshell:end -->
The title bar is the system's: Flutter draws inside the window that the system frames, and the template leaves it
so. The navigation pane carries the app's mark and name instead. The window's title is written in each platform
folder (see [Renaming the app](#renaming-the-app)).

### Stack

Flutter 3.41 and Dart 3.11, Material 3, `flutter_localizations` and `intl` for the texts, `web` for the browser's
storage, `cupertino_icons` for the icons Flutter's text fields draw in their macOS menus, and nothing else: no state
library (the settings are a `ChangeNotifier`, given to the pages by an `InheritedNotifier`) and no plugin.
`flutter_lints` checks the code.

## Theme

Material 3 draws every colour from one seed, the accent. `buildTheme`, in `lib/theme/app_theme.dart`, gives the
default accent the scheme of `AppColors`, which is what `ColorScheme.fromSeed` draws from it, written out so that you
can change a colour there; any other accent goes through `ColorScheme.fromSeed`. The app takes light or dark from the
"Theme" setting, or follows the system.

- Colours come from `Theme.of(context).colorScheme` (`primary`, `surface`, `onSurface`…), never from a written
  colour: a page then follows the theme and the accent.
- Success and warning, which Material's scheme lacks, are `Theme.of(context).extension<StatusColors>()!`.
- `schemeVariant`, in the same file, says how the scheme follows the accent: `fidelity` keeps it as picked,
  `tonalSpot` is Material's own default, with quieter colours.
- What the app's components share (cards, text fields, the navigation pane) is set once, in `buildTheme`.

The names that the create-bodyshell templates share, and what each one is here:

| Common name | Here |
| --- | --- |
| background | `colorScheme.surface` |
| surface | `colorScheme.surfaceContainerLow` (cards, the navigation pane) |
| text | `colorScheme.onSurface` |
| text-muted | `colorScheme.onSurfaceVariant` |
| accent | `colorScheme.primary` |
| success | `StatusColors.success` |
| warning | `StatusColors.warning` |
| danger | `colorScheme.error` |
| border | `colorScheme.outlineVariant` |

`docs/tokens.md` lists the colours of `AppColors` and `StatusColors`, with the texts that must stay readable on each;
`tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs. As any other accent is
computed while the app runs, `test/theme_test.dart` also builds the theme of every swatch and of a few extreme
accents, in light and in dark, and fails when a text has less than 4.5:1 of contrast on what it stands on.

## Appearance settings

Settings are saved in `settings.json`, in a folder of the app's own: two apps made from the template do not share
them.

| System | Where |
| --- | --- |
| Windows | `%APPDATA%\bodyshell` |
| macOS | `~/Library/Application Support/bodyshell`, inside the app's container (the app is sandboxed) |
| Linux | `$XDG_CONFIG_HOME/bodyshell`, or `~/.config/bodyshell` |
| Web | the browser's `localStorage`, under the key `bodyshell.settings` |

`BODYSHELL_CONFIG_DIR` points a desktop app at another folder (tests, a portable install). The About page shows
where the settings are.

| Setting | `settings.json` | Values | Default |
| --- | --- | --- | --- |
| Theme | `themeMode` | `system`, `light`, `dark` | `system` |
| Accent colour | `accent` | `#RRGGBB` | `#4F5BD5` |
| Language | `language` | `system` (the language of the device), `en`, `fr` | `system` |
| Navigation pane folded | `navCollapsed` | `true`, `false` | `false` |
| Compact page spacing | `compact` | `true`, `false` | `false` |
| Skip page and theme transitions | `reduceMotion` | `true`, `false` | `false` |

A value the app does not know takes its default. "Restore the default appearance", on the Appearance page, resets
the theme, accent, spacing and transitions. It keeps the language and the folded pane. In a window narrower than
640 pixels the pane stays folded, whatever the setting.

Press Ctrl+K or tap the search button in the pane to find a page by name. Press Enter to open the first match,
tap a result to open it, or press Escape to return.

## Languages

The texts are in `lib/l10n/app_en.arb` (the reference, with every key) and `lib/l10n/app_fr.arb` (the same keys).
`flutter gen-l10n` writes `lib/l10n/app_localizations*.dart` from them, as `l10n.yaml` says; `flutter pub get`,
`flutter run`, `flutter build` and `flutter test` run it too, so those files are not committed. The Appearance page
chooses the language, or "System" to follow the device (English when the device speaks neither); texts change at
once, without restarting.

- In a widget: `AppLocalizations.of(context).homeTitle`, with `l10n/app_localizations.dart` imported.
- A text with a value writes it in braces (`"itemsLeft": "{count} left"`) and describes it under `@itemsLeft` in
  `app_en.arb`; it becomes a method, `l10n.itemsLeft(3)`.
- Material's own texts (dialogs, the date picker, the licences page) come from `flutter_localizations`, in the same
  language.
- `test/l10n_test.dart` checks that every language has the keys and the placeholders of English, and that every text
  is used. A text the code names but no file has does not compile: `flutter analyze` finds it.
- To add a language, copy `app_fr.arb` to, say, `app_de.arb`, set its `@@locale` to `de`, translate it, add
  `'de': 'Deutsch'` to `languageNames` in `lib/l10n/languages.dart`, and run `flutter gen-l10n`.

## Adding a page

1. Create the page in `lib/pages/`, say `projects_page.dart`: a widget whose `build` returns an `AppPage` (a title
   and children), as `about_page.dart` does.
2. Give it a name in both languages: `navProjects` in the two `.arb` files, then `flutter gen-l10n`.
3. Add its `AppDestination` to `destinations`, in `lib/shell/destinations.dart`: an `id`, two icons,
   `label: (l10n) => l10n.navProjects` and `builder: (context, openPage) => const ProjectsPage()`.

The navigation pane lists the destinations in that order, and the first one opens at launch. A page opens another
one with the `openPage` its builder receives: `openPage('appearance')`.

## Renaming the app

`create-bodyshell` already gave the app its names. To change them later, there are three:

| Name | Where |
| --- | --- |
| The name people read, `Bodyshell` | `appName` and the texts that hold it in `lib/l10n/*.arb`; the window title in `windows/runner/main.cpp` and `linux/runner/my_application.cc`, and `CFBundleDisplayName` in `macos/Runner/Info.plist`; `FileDescription` and `ProductName` in `windows/runner/Runner.rc`; `web/index.html` and `web/manifest.json`; `description` in `pubspec.yaml` |
| The package and the executable, `bodyshell` | `name` in `pubspec.yaml` and the `package:bodyshell/` imports of `test/`; `project(...)` and `BINARY_NAME` in `windows/CMakeLists.txt`, `InternalName` and `OriginalFilename` in `Runner.rc`; `BINARY_NAME` in `linux/CMakeLists.txt`; `PRODUCT_NAME` in `macos/Runner/Configs/AppInfo.xcconfig` and `bodyshell.app` in `macos/Runner.xcodeproj`; `appFolder` in `lib/app_info.dart` (the settings folder) |
| The identifier, `com.example.bodyshell` | `APPLICATION_ID` in `linux/CMakeLists.txt`; `PRODUCT_BUNDLE_IDENTIFIER` in `AppInfo.xcconfig` and in `macos/Runner.xcodeproj/project.pbxproj` |

The package name is a Dart identifier: lower case letters, digits and `_`, and neither a reserved word nor the name
of a package the app uses. The `BODYSHELL_CONFIG_DIR` variable is named in `lib/app_info.dart`.

| To change | Where |
| --- | --- |
| Icon | `windows/runner/resources/app_icon.ico`, `macos/Runner/Assets.xcassets/AppIcon.appiconset/`, `web/favicon.png` and `web/icons/`, and `assets/icons/app_icon.png` (the navigation pane and the About page). On Linux the window has no icon until the app is packaged with a `.desktop` file. |
| Version | `version` in `pubspec.yaml` and `appVersion` in `lib/app_info.dart` (a test keeps them equal) |
| Company and copyright | `CompanyName` and `LegalCopyright` in `windows/runner/Runner.rc`, `PRODUCT_COPYRIGHT` in `macos/Runner/Configs/AppInfo.xcconfig`, `LICENSE` |
| Window size at start | `Win32Window::Size` in `windows/runner/main.cpp`, `gtk_window_set_default_size` in `linux/runner/my_application.cc`, the window of `macos/Runner/Base.lproj/MainMenu.xib` |

## Third-party licences

The template is under the MIT licence (`LICENSE`). Details are in `THIRD_PARTY_NOTICES.md`, and the About page shows
the licences of everything the app ships ("Show the licences").

| Part | Licence |
| --- | --- |
| Flutter: framework, engine, and the platform folders that `flutter create` wrote | BSD-3-Clause |
| Dart SDK and its packages (`intl`, `web`, `collection`, `characters`, `meta`, `path`, `vector_math`) | BSD-3-Clause |
| `material_color_utilities`, `clock` | Apache-2.0 |
| `cupertino_icons` | MIT |
| Material Icons, the font of the icons, shipped with the app | Apache-2.0 at its source, CC BY 4.0 in the copy Flutter ships |
