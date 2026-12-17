# Bodyshell

A desktop app with the look of **Filee** (MIT, Myeonggu Kim "KnifeLemon" and contributors): the same "Soft" theme,
the same live appearance settings and the same shell with a collapsible side navigation, in English and French.
Made with [create-bodyshell](https://github.com/devohmycode/bodyshell), template `avalonia`.

Filee's own features (conversion engines, radial menu, installer) are not part of it: only the interface is left.

## Getting started

You need the .NET 10 SDK (`winget install Microsoft.DotNet.SDK.10` on Windows).

```powershell
dotnet run --project src/Bodyshell          # starts the app
dotnet build -c Release                   # builds the solution
dotnet test                               # the tests: the interface driven with the keys and the pointer
dotnet publish src/Bodyshell -c Release -r win-x64 --self-contained -o publish   # a folder to ship
```

The solution also opens in Visual Studio 2026 or Rider (`Bodyshell.slnx`). The app runs on Windows, Linux and macOS.

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack avalonia --profile files
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `files` | `core`, `files` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | window, side navigation, home, appearance and about pages, Soft and Material You themes, styled base controls, settings, English and French, the tests (always there) |
| `files` | a Files page: places and drives, path bar, list or tiles, sorting, filter, preview, opening with the system app |
| `gallery` | a Components page that shows the 24 base components, and the ones the template writes itself, with the tests that walk it with the keys |

A module left out can be added later, from the project folder. The command regenerates the template with and
without the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add files
```

## What is inside

| Part | Where |
| --- | --- |
| Main window (1080 × 760, fitted to the work area of a smaller screen), collapsible side navigation (230 px or 64 px) | `src/Bodyshell/Views/MainWindow.axaml` and `.axaml.cs`, `ViewModels/MainWindowViewModel.cs` |
| Home page | `Views/Pages/HomePage.axaml` |
| Appearance page (live settings) | `Views/Pages/AppearancePage.axaml`, `ViewModels/Pages/AppearancePageViewModel.cs` |
| About page (version, licences) | `Views/Pages/AboutPage.axaml` |
| Soft theme (light and dark colours, what every control shares) | `Styles/Soft.axaml` |
| Each control's own look (button, card, select…), one file each, included by `App.axaml` after the theme | `Styles/*.axaml` |
| Accent, corner radius and font resources | `Services/SoftPalette.cs` |
| Material You palette (Material 3) | `Services/MaterialYouPalette.cs` |
| Applying the theme while the app runs | `Services/ThemeService.cs` |
| Reduced motion, window zoom | `Services/Motion.cs`, `Services/UiZoom.cs` |
| Following the system while the app runs (animation effects, high contrast) | `Services/SystemPreferences.cs`, `Services/SystemContrast.cs` |
| The Menu key and Shift+F10 open a control's context menu | `Controls/ContextMenuKeys.cs` |
| Settings and saving (`settings.json`) | `Settings/AppSettings.cs`, `Settings/SettingsStore.cs` |
| Custom colours (`theme.json`) | `Settings/CustomTheme.cs`, `docs/CUSTOM-THEMES.md` |
| Translations (English, French) | `Assets/i18n/`, `Services/Localizer.cs` |
| Icons (24 × 24 geometries) | `Styles/Icons.axaml` |
| Embedded Noto Sans font | `Assets/Fonts`, `Services/AppFontCollection.cs` |
| Tests, and what they do with the interface | `tests/Bodyshell.Tests/` (`TestApp.cs`, `Ui.cs`) |

<!-- @bodyshell:if files -->
The file browser is in `Views/Pages/FilesPage.axaml`, `ViewModels/Pages/FilesPageViewModel.cs`, `Services/Files/`
and `Styles/FileIcons.axaml` (see [File browser](#file-browser)).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
The component gallery is in `Views/Pages/ComponentsPage.axaml`, the dialogs in `Views/AppDialog.axaml` and
`Views/ConfirmDialog.axaml`, the components the template writes itself in `Controls/` (see [Components](#components)).
<!-- @bodyshell:end -->

### Stack

- .NET 10, C# (latest), `Nullable` on
- Avalonia 12.1.4 with the Fluent theme and the colour picker (`Avalonia.Controls.ColorPicker`)
- CommunityToolkit.Mvvm 8.4.2 (`ObservableObject`, `[ObservableProperty]`, `[RelayCommand]`)
- Compiled bindings by default (`AvaloniaUseCompiledBindingsByDefault`)
- Package versions in one place, `Directory.Packages.props`
- Tests: xUnit (xunit.v3 4.0.4) on Microsoft.Testing.Platform, which `global.json` asks for, and Avalonia's headless
  platform (`Avalonia.Headless`), which runs the app's interface with no window on screen
- JSON source generation (`AppJsonContext`), ready for trimming and Native AOT

## Theme

`docs/tokens.md` lists every colour of the Soft theme with its light and dark values, its line and the texts that must
stay readable on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after
a change.

Every colour is a dynamic resource: a control that says `{DynamicResource SurfaceBrush}` follows the theme, the accent
and the light or dark mode with no other code.

| Resource | Light | Dark | Role |
| --- | --- | --- | --- |
| `PageBrush` | `#F6F5F1` | `#1B1B19` | Window background |
| `SurfaceBrush` | `#FFFFFF` | `#262624` | Cards, navigation pane |
| `SurfaceAltBrush` | `#EFEDE6` | `#31312E` | Badges, hover, insets |
| `SubtleBorderBrush` | `#16000000` | `#1CFFFFFF` | Quiet outlines |
| `TextPrimaryBrush` | `#1F1E1D` | `#F1EFE8` | Text |
| `TextSecondaryBrush` | `#6B6A66` | `#AEACA4` | Secondary text, captions |
| `DangerBrush` | `#C73A39` | `#F09595` | Errors, deleting |
| `SuccessBrush` | `#0F7A5A` | `#5DCAA5` | Success |
| `WarningBrush` | `#9A5B0C` | `#EF9F27` | Warnings |
| `AccentBrush` | `#7F77DD` | `#7F77DD` | Accent (adjustable) |
| `AccentSoftBrush`, `AccentFaintBrush` | accent at 18 % and 9 % | same | Selection, tinted hover |
| `AccentStrongBrush` | accent 25 % darker | same | Text on a tinted background |
| `OnAccentBrush` | white or `#16141A`, whichever reads better | same | Text on the accent |
| `CardShadow` | `0 1 3 #12000000, 0 6 18 #0D000000` | `0 1 3 #40000000, 0 8 24 #33000000` | Card shadow |

Corner radii come from the "Corner radius" setting (`SoftPalette.ApplyCornerRadius`): `SoftRadius` = r (16 by
default), `SoftRadiusSmall` = 0.55 r (9), `SoftRadiusLarge` = 1.35 r (22), `SoftRadiusPill` = 2.5 r.

Font: the embedded Noto Sans (Regular, Medium, Bold), then the system fonts. Base size 14.

Ready-made style classes: `TextBlock.h1`, `.h2`, `.muted`, `.caption`, `.label`; `Border.card`, `.chip`, `.badge`,
`.status.ok/.warn/.danger`; `Button.accent`, `.ghost`, `.icon`, `.danger`, `.navlink`; `ProgressBar.soft`;
`ListBox.nav`, `ListBox.soft`.

## Appearance settings

They are all on the **Appearance** page, apply at once and are saved in `settings.json`.

| Setting | Default | Values |
| --- | --- | --- |
| Theme style | Soft | Soft, Material You |
| Mode | System | System, Light, Dark |
| Accent colour | `#7F77DD` | 8 swatches, a colour picker, or `#RRGGBB` |
| Pastel presets | none | Monochrome, Lavender, Peach, Mint, Rose, Sky, Amber, Sage (one tint for light, one for dark) |
| Corner radius | 16 | 0 to 28 |
| Use the system font | no | yes, no |
| Reduce motion | follows the system | yes, no |
| Window size | 100 % | 70 % to 180 %, also Ctrl + mouse wheel, Ctrl + plus, Ctrl + minus, Ctrl + 0 |
| Language | System | System, English, Français |
| Collapsed menu | no | the button at the bottom of the navigation pane |

Two things follow Windows while the app runs, without a restart. With "Reduce motion" left to the system, turning
animation effects off or on in Windows (Accessibility → Visual effects) reaches every open window and menu at once.
A contrast theme (Accessibility → Contrast themes) paints the app in its colours: opaque surfaces, solid outlines,
one text colour, the system's highlight for the accent, no shadows. It wins over the style, the accent and
`theme.json`, which stay saved and come back when it is turned off. Menus fade in over 200 ms, or appear at once with
reduced motion.

The data folder is `%APPDATA%\Bodyshell` on Windows, `~/.config/Bodyshell` on Linux and
`~/Library/Application Support/Bodyshell` on macOS. The `BODYSHELL_DATA_DIR` variable moves it.

A `theme.json` file in that folder replaces the base colours (background, surfaces, text, states) for light and dark.
The format and an example (Nord) are in `docs/CUSTOM-THEMES.md`.

## Translations

The app speaks English and French. Appearance › Language picks one, or "System" to follow the operating system
(English when the system language is neither).

- Messages are flat JSON files in `src/Bodyshell/Assets/i18n/`: `en.json` and `fr.json` for the shell, and one pair per
  module (`<module>.en.json`, `<module>.fr.json`). `Services/Localizer.cs` merges every file of the language in use,
  so a module brings and takes away its own messages.
- In XAML, a message is a dynamic resource named after its key: `Text="{DynamicResource nav.home}"`. It changes as
  soon as the language does.
- In C#, `loc["nav.home"]`, `loc.Format("app.version", version)` for a message with `{0}` placeholders (numbers and
  dates follow the language), and `loc.Plural("items", count)` for a message with `items.one` and `items.other`
  forms (French puts 0 in the singular, English in the plural).
- `node scripts/check-messages.mjs` checks that English and French have the same keys and placeholders, that every
  key used in XAML or C# exists, and that every key is used; `npx create-bodyshell verify` runs it after
  `dotnet build`.
- To add a language, copy every `*fr.json` file to `*de.json` (for example), translate them, and add the code and
  its name to `Languages` and `Names` in `Services/Localizer.cs`.

<!-- @bodyshell:if files -->
## File browser

The **Files** page is a small file browser to build on: a file manager, a picker for documents, a media library…

- **Places and drives** on the left: home, desktop, documents, downloads, pictures, music, videos, then the fixed,
  removable and network drives with their free space (on Linux and macOS, the root and the mounted volumes).
- **Path bar**: each folder of the path is a button; the pencil, or Ctrl+L, turns it into a text box where a path
  can be typed (Enter opens it, Escape cancels).
- **List or tiles**: the list sorts by name, date, kind or size (a second click reverses), folders first and numbers
  in natural order (`file2` before `file10`). When the pane is narrow, the Kind and then the Modified columns give
  way to the name.
- **Filter** (Ctrl+F) on the name, **hidden items** on demand (they show faded), **preview pane** with the facts of
  the chosen item, the picture of an image, the first lines of a text file.
- **Opening**: double click or Enter opens a folder in place and a file with the app the system chooses for it.
  The context menu and the preview pane copy the path; "Show in the file manager" opens the folder in Explorer,
  Finder or the Linux file manager.
- **Keyboard**: Backspace or Alt+Left back, Alt+Right forward, Alt+Up parent folder, F5 refresh.
- Errors (a missing folder, a folder you may not open) show in a banner above the list.

How it is built:

| Part | Where |
| --- | --- |
| Reading folders, places and drives, the start of a text file | `Services/Files/FolderReader.cs` |
| Kinds of files by extension, and their icons | `Services/Files/FileKinds.cs`, `Styles/FileIcons.axaml` |
| What a row holds | `Services/Files/FileEntry.cs` |
| State, navigation history, sorting, filter, preview | `ViewModels/Pages/FilesPageViewModel.cs` |
| Layout, keyboard and clipboard | `Views/Pages/FilesPage.axaml` and `.axaml.cs` |

The page implements `IFillsWindow`, so the shell gives it the whole window and it scrolls its own list. Folders are
read off the UI thread and a new folder cancels the reading of the previous one. To add a kind of file, add its
extension to `FileKinds.Of`; to give it another icon, add a geometry to `Styles/FileIcons.axaml` and return its key
from `FileKinds.IconKey`.

The browser reads and opens; it does not copy, move, rename or delete. Those actions, a recycle bin and thumbnails
are the natural next steps.
<!-- @bodyshell:end -->

<!-- @bodyshell:if gallery -->
## Components

The **Components** page shows the 24 base components every windowed bodyshell app has, in the states they need,
in five groups:

- acting and typing: `button`, `text-field`, `textarea`;
- choosing: `checkbox`, `switch`, `radio-group`, `select`, `slider`, `tabs`, `list`, `table`;
- on top of the page: `dialog`, `confirm-dialog`, `dropdown-menu`, `tooltip`;
- telling what happens: `progress-bar`, `spinner`, `toast`, `alert`, `badge`, `empty-state`;
- arranging: `card`, `separator`, `collapsible`.

A last card shows a few more controls: search field, number field, toggle button, chip and status tags. The list
also has a context menu, opened by a right click, the Menu key or Shift+F10, whose actions answer their keys in the
list too (F2 renames, Ctrl+D duplicates, Delete deletes, and the focus moves to the row that takes the deleted one's
place). The menu acts on the item it was opened for: if the selection changed meanwhile, it does nothing and says so.

Most are Avalonia's own controls, dressed for both themes by `Styles/Soft.axaml` and a file of their own in `Styles/`
(`Button.axaml`, `Select.axaml`, `Card.axaml`…): `Button`, `TextBox` under a
`Label` (errors come from the view model through `INotifyDataErrorInfo`), `CheckBox`, `ToggleSwitch`, `RadioButton`,
`ComboBox`, `Slider`, `TabControl`, `ListBox`, `TableView` (Avalonia's read-only table, since 12.1), `MenuFlyout`,
`ToolTip`, `ProgressBar`, `Separator`, `Expander`, and `WindowNotificationManager` for the toasts. Cards and badges
are a `Border` with class `card` or `badge`.

The template writes the rest itself, where Avalonia has nothing:
- `Views/AppDialog.axaml`, a modal dialog with a heading, a body and two actions, and `Views/ConfirmDialog.axaml`;
- `Controls/Toast.axaml` (what a toast holds, and its timing: it stays while hovered), `Controls/Alert.axaml`,
  `Controls/Spinner.axaml` and `Controls/EmptyState.axaml`;
- `Controls/RadioGroup.cs` (one tab stop and the arrows for a group of radio buttons), `Controls/FocusToolTip.cs`
  (a tooltip on keyboard focus, hidden by Escape) and `Controls/TableSort.cs` (sorting a `TableView` from its
  headers).

`Controls/TableKeyboard.cs`, turned on for every `TableView` by `Styles/Table.axaml`, gives
the table its keys: Avalonia makes the whole table one tab stop that lands on its first header, so Tab never reached
the rows. Tab now goes through the headers, then to the rows as one stop that comes back to the selected row. A row
reads its item's `ToString()` to assistive technology.

`npx create-bodyshell show <name>` prints a component's example from this page; `npx create-bodyshell add <name>`
brings one into a project that lacks it, with the texts it shows and not the rest of the page. Any other Avalonia
project takes them too, from the registry: [Installing an avalonia
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-avalonia-component).

`tests/Bodyshell.Tests/GalleryKeyboardTests.cs` walks the page with the keys on Avalonia's headless platform, one
test per component: every tab stop has an accessible name, and the radio group, the tab row, the list and the table's
rows are one stop each; Enter and Space press a button; the check box goes from mixed to on; the radio group's arrows
move, choose and wrap; the select opens with Enter, Space or Alt+Down and Escape keeps its value; the slider answers
the arrows, Page Up, Page Down, Home and End; the list's arrows, Home, End, first letters and Enter; the table's sort
headers and rows; the dialog keeps the focus and gives it back on Escape; the confirm dialog starts on Cancel; the
menu's arrows and Escape; the tooltip on keyboard focus after its delay, hidden by Escape; a toast that never takes
the focus and stays while hovered; the collapsible's Enter and Space.

Checked by hand on Windows 11 (in French), in a generated app driven with keys posted to its window, UI Automation
and a log of where the focus went: the Tab order through the whole page and the accessible name of every stop; Enter
and Space on the buttons; Space on the check boxes (mixed, on, off) and the switch; the radio group as one stop, its
arrows wrapping, Shift+Tab back to the checked button; the select opened by Enter, Space and Alt+Down, Escape keeping
the value, the arrows and the first letters; the slider's arrows, Page Up, Page Down, Home and End; the tabs'
arrows; the list's arrows, Home, End, Enter, Shift+Down and Ctrl+Space; the table's headers, then its rows as one
stop, the arrows, and Shift+Tab back to the selected row; both dialogs keeping the focus inside, closed by Escape,
the focus back on their button; the menu opened by Enter and closed by Escape, the focus back on its button; the
tooltip on keyboard focus after half a second, hidden by Escape; a toast that never took the focus and went after
five seconds; the collapsibles' Enter and Space. That walk found the table's rows out of Tab's reach and wrong accessible
names (two buttons read as "Avalonia.Controls.StackPanel", the rows as their record, the number field's text box as
nothing), now fixed.

Not checked by hand: the toast's pause while hovered and the arrows inside the open menu (the tests cover both), a
real screen reader, the English texts, Linux and macOS.
<!-- @bodyshell:end -->

## Adding a page

1. Create `ViewModels/Pages/ProjectsPageViewModel.cs` (an `ObservableObject` whose name ends in `PageViewModel`).
2. Create `Views/Pages/ProjectsPage.axaml` and its `.axaml.cs`. `ViewLocator` pairs the two by name.
3. Add `new NavItem("nav.projects", "Icon.Folder", () => new ProjectsPageViewModel(), loc)` to the constructor of
   `MainWindowViewModel`.
4. Add the `nav.projects` key to `Assets/i18n/en.json` and `fr.json`.

A page that scrolls on its own (a long list, an editor) implements `IFillsWindow`: the shell then stops scrolling it
and lets it use the full width.

## Renaming the app

`create-bodyshell` already gave the app its name. To change it later, the name "Bodyshell" appears in:

1. The `src/Bodyshell` folder, the `Bodyshell.csproj` and `Bodyshell.slnx` files, and the project path in the solution.
2. `AssemblyName` and `RootNamespace` in the `.csproj`, then the `Bodyshell` namespace across the code (rename it in
   the IDE, or search and replace `Bodyshell` with the new name in `src`).
3. The `avares://Bodyshell/...` addresses (they follow the assembly name) and the `fonts:Bodyshell` font key
   (`Services/AppFontCollection.cs`, `Services/SoftPalette.cs`).
4. `SettingsStore.AppFolder` (the data folder) and the `BODYSHELL_DATA_DIR` variable.
5. The `app.name` and `app.tagline` messages in `Assets/i18n/*.json`, and `Title` in `Views/MainWindow.axaml`.
6. `assemblyIdentity` in `app.manifest`.
7. The icon: `Assets/Icons/bodyshell.ico` and `bodyshell.png`.
8. The version: `Version` in `Directory.Build.props`.

## Differences from Filee

- The embedded fonts are limited to Latin Noto Sans (Filee also embeds Arabic, CJK, Thai and other scripts).
  `SoftPalette.FontFamilies` shows where to add them.
- Messages are plain flat JSON files, in English and French (Filee has about thirty languages).
- Logging is reduced to `Services/AppLog.cs` (debug output) and dependency injection to three static objects in `App`
  (Filee uses Microsoft.Extensions.Logging and DependencyInjection).
- The preview card of the Appearance page shows generic controls instead of Filee's radial menu.
- Filee's own settings (radial menu opacity, progress ring) are gone; the language and a reset button are on the
  Appearance page.
- The drag cursor of the chips (`Border.chip`) is gone, and badges are centred vertically.
- The title bar is the system's, as in Filee.

## Third-party licences

The app is MIT-licensed (`LICENSE`, with Filee's notice). The details are in `THIRD_PARTY_NOTICES.md`: Filee (MIT),
Avalonia (MIT), CommunityToolkit.Mvvm (MIT), Material Design Icons (Apache-2.0), Lucide (ISC), Noto Sans (SIL OFL 1.1),
the Nord palette of the theme example (MIT).
