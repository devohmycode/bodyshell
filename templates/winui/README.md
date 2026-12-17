# Bodyshell

A Windows desktop app on WinUI 3 and the Windows App SDK: a window with its own title bar, a navigation pane that
folds to its icons, a light or dark theme, an accent colour, a Mica, Mica Alt or Acrylic window, English and French.
Made with [create-bodyshell](https://github.com/devohmycode/bodyshell), template `winui`.

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack winui --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | title bar, navigation pane, Home, Appearance and About pages, theme, accent colour, window material, settings, English and French (always there) |
| `gallery` | the Components page, which shows the WinUI controls in the theme and a confirm dialog |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

You need Windows and the .NET 10 SDK; Visual Studio is not needed.

```bash
dotnet build
dotnet run --project src/Bodyshell
```

The app is not packaged: there is no MSIX and no certificate, and the `.exe` in `src/Bodyshell/bin` runs as it is,
with the Windows App SDK beside it (`WindowsAppSDKSelfContained`). A plain `dotnet build` makes it for the processor
of the machine; `-r win-x64` or `-r win-arm64` chooses one. It runs on Windows 10 1809 and later; Mica and Mica Alt
need Windows 11.

## What is inside

| Part | Where |
| --- | --- |
| Window: title bar, navigation pane, the page on screen | `src/Bodyshell/MainWindow.xaml` |
| Pages: Home, Appearance, About | `src/Bodyshell/Views/Pages/` |
| Theme, accent colour, window material | `src/Bodyshell/Services/ThemeService.cs`, `src/Bodyshell/Services/AccentService.cs` |
| Texts and the language | `src/Bodyshell/Services/Localizer.cs`, `src/Bodyshell/Strings/` |
| Settings and where they are saved | `src/Bodyshell/Settings/` |
| Colours, and the styles of a page: column, section title, hint | `src/Bodyshell/Styles/Theme.xaml` |
| The controls' looks: danger button, card, separators | `src/Bodyshell/Styles/Button.xaml`, `Card.xaml`, `Separator.xaml` |

<!-- @bodyshell:if gallery -->
The Components page is `src/Bodyshell/Views/Pages/ComponentsPage.xaml`, and the controls WinUI lacks (table, toast,
empty state) are in `src/Bodyshell/Controls/`.
<!-- @bodyshell:end -->

### Stack

.NET 10, WinUI 3 and the Windows App SDK 2.7, and nothing else: the controls are WinUI's own, styled by its theme
(the Fluent design of Windows 11). The window draws its title bar with WinUI's `TitleBar` control, which holds the
back button and the button that folds the navigation pane.

## Theme

The template keeps WinUI's theme and changes three things in it, from the settings:

- **Light, dark or system**: the window's content takes `RequestedTheme`, and the title bar's buttons follow
  (`AppWindow.TitleBar.PreferredTheme`).
- **Accent colour**: "System" follows the accent colour of Windows; a swatch or a picked colour replaces it. The
  colour and its lighter and darker shades go into the `SystemAccentColor*` resources before the window opens, and
  WinUI's accent brushes are recoloured when it changes, so that every control changes at once.
- **Window material**: Mica, Mica Alt, Acrylic or a plain background. Where Windows cannot draw Mica (Windows 10),
  the window takes Acrylic, and where it cannot draw Acrylic either, a plain background. A contrast theme, or
  transparency effects turned off in Windows, give a plain background too, at once and while the app runs
  (`Services/SystemPreferences.cs`); the choice stays saved and comes back with them, and the Appearance page says so.
- **Animation effects**: turned off in Windows, even while the app runs, the pages, the toasts and the spinner stand
  still; WinUI's own controls follow Windows by themselves.

Use WinUI's theme resources in your pages (`{ThemeResource CardBackgroundFillColorDefaultBrush}`,
`{ThemeResource AccentTextFillColorPrimaryBrush}`, `{StaticResource BodyStrongTextBlockStyle}`…) and they follow all
three. `App.xaml` merges, after WinUI's own resources, a dictionary per control look (`Styles/Button.xaml`:
`DangerButtonStyle`, a button that destroys, in WinUI's critical colour; `Styles/Card.xaml`: `CardStyle`;
`Styles/Separator.xaml`: `HorizontalSeparatorStyle` and `VerticalSeparatorStyle`), then the theme, `Styles/Theme.xaml`,
with the styles of a page: `PageColumnStyle`, `SectionTitleStyle` and `HintTextStyle`.

### Colours

`Styles/Theme.xaml` also writes out, in its theme dictionaries ("Light", and "Default" for dark), the WinUI colours that the
app's texts are drawn in and stand on: the window, cards, text, the accent, the critical, success and caution colours.
They keep WinUI's names and values, so the app looks the same, and `docs/tokens.md` lists them with the pairs of a
text and its background that must stay readable; `tokens.json` holds the same for tools, and
`npx create-bodyshell verify` checks those pairs. The accent there is Windows 11's default blue: `AccentService` writes
the accent in use over it before the window opens.

A colour changed in `Styles/Theme.xaml` reaches what reads its name (`{ThemeResource TextFillColorPrimaryBrush}` in a page,
some controls); WinUI's controls keep copies of their own (`ButtonForeground`…), which you override by their own names.

## Components

The app offers the 24 base components of a windowed app, under the names every bodyshell template gives them
(`npx create-bodyshell list --components --stack winui` lists them). Each one is WinUI's own control in its theme,
except three that WinUI lacks:

| Component | WinUI |
| --- | --- |
| `button` | `Button`: `AccentButtonStyle` (primary), the default look (secondary), `SubtleButtonStyle` (quiet), `DangerButtonStyle` (danger, in `Styles/Button.xaml`) |
| `text-field`, `textarea` | `TextBox` with `Header`, `PlaceholderText` and a `Description` that holds the hint or the error; `AcceptsReturn`, wrapping and `MaxHeight` for the area |
| `checkbox`, `switch`, `radio-group`, `select`, `slider` | `CheckBox` (`IsThreeState` for mixed), `ToggleSwitch`, `RadioButtons`, `ComboBox`, `Slider` |
| `tabs`, `list` | `SelectorBar`, `ListView` |
| `dialog`, `confirm-dialog` | `ContentDialog`; a confirmation starts on its safe answer and gives its destructive one `DangerButtonStyle` |
| `dropdown-menu`, `tooltip` | `DropDownButton` with a `MenuFlyout`, `ToolTipService.ToolTip` |
| `progress-bar`, `spinner`, `alert`, `badge` | `ProgressBar`, `ProgressRing`, `InfoBar`, `InfoBadge` |
| `card`, `separator`, `collapsible` | a `Border` with `CardStyle`, a `Rectangle` with `HorizontalSeparatorStyle` or `VerticalSeparatorStyle`, `Expander` |
| `table`, `toast`, `empty-state` | written by the template in `src/Bodyshell/Controls`: `DataTable`, `ToastHost`, `EmptyState` |

The three controls of `src/Bodyshell/Controls` come with the gallery module; `npx create-bodyshell add table` (or
`toast`, `empty-state`) brings one into a project made without it.

<!-- @bodyshell:if gallery -->
The Components page shows each one in a block of its own, and its code adds what WinUI's controls leave to the app:
Page Up and Page Down on the slider, the tab under the focus opened as the arrows move, Enter, a double click and
typing in the list, and the hint that turns into an error under a field. The list's items have a context menu (a right
click, the Menu key or Shift+F10) whose actions also answer F2, Ctrl+D and Delete while the focus is in the list;
it acts on the item it was opened on, and does nothing, saying why, if that item is gone or no longer selected.
<!-- @bodyshell:end -->

No test in the project drives them yet. They were checked through UI Automation when the template got them: the keys
of each one (arrows, Home and End, Page Up and Page Down, Enter, Space, Escape, typing), the focus that stays in a
dialog and goes back to its button, the confirmation that starts on Cancel, the menu that skips its disabled item, the
table sorted from its header, and the toast that goes away by itself without taking the focus. They were looked at in
light and dark, in English and French. The tooltip, a click on a label, the hover that holds a toast and what a screen
reader says were not checked that way.

## Appearance settings

Settings are saved in `settings.json`, in `%APPDATA%\Bodyshell`: two apps made from the template have their own
folder. `BODYSHELL_DATA_DIR` points the app at another folder (tests, a portable install).

| Setting | `settings.json` | Values | Default |
| --- | --- | --- | --- |
| Theme | `theme.mode` | `System`, `Light`, `Dark` | `System` |
| Accent colour | `theme.accent` | `#RRGGBB`, or `null` for the accent colour of Windows | `null` |
| Window material | `theme.backdrop` | `Mica`, `MicaAlt`, `Acrylic`, `Solid` | `Mica` |
| Language | `language` | `auto` (the language of Windows), `en-US`, `fr-FR` | `auto` |
| Navigation pane folded | `navCollapsed` | `true`, `false` | `false` |

"Restore the default appearance", on the Appearance page, resets the theme, the accent and the material, and keeps
the language.

## Languages

The texts are in `src/Bodyshell/Strings/en-US/Resources.resw` (the source, with every key) and
`src/Bodyshell/Strings/fr-FR/Resources.resw` (the same keys). The Appearance page chooses the language, or "System" to
follow Windows; texts change at once, without restarting.

- In XAML: `Text="{x:Bind Loc.Get('home.title')}"`. A page derives from `LocalizedPage`, which gives it `Loc` and calls
  its `UpdateTexts()` (`Bindings.Update()`) when the language changes.
- In C#: `Loc["home.title"]`, or `Loc.Format("key", value)` for a text with `{0}`.
- A dot in a key groups texts (`home.title`, `home.subtitle`); a key cannot also be the group of other keys
  (`theme.mode` and `theme.mode.Light` cannot both exist), which the resource compiler refuses.
- Texts that WinUI's controls carry themselves (a toggle switch's On and Off, a date picker's placeholder) follow the
  language of Windows: give them yours, as the gallery does with `OnContent`, `OffContent` and `PlaceholderText`.
- To add a language, copy `Strings/fr-FR` to, say, `Strings/de-DE`, translate it, and add it to `Languages` in
  `Services/Localizer.cs`.

`node scripts/check-messages.mjs`, which `npx create-bodyshell verify` runs after the build, checks that both
languages have the same keys, that every key the code names exists and that every key is used.

## Adding a page

1. Create the page in `src/Bodyshell/Views/Pages/`, deriving from `LocalizedPage`, with
   `protected override void UpdateTexts() => Bindings.Update();`.
2. Give it a name in both languages: `nav.<tag>` in the two `Resources.resw`.
3. Add its item to the navigation pane in `MainWindow.xaml`, with a `Tag`, and map that `Tag` to the page's type in
   `Pages`, in `MainWindow.xaml.cs`.

## Renaming the app

`create-bodyshell` already gave the app its name. To change it later, the name appears in `Bodyshell.slnx`, the
folder and project `src/Bodyshell/Bodyshell.csproj` (with `AssemblyName` and `RootNamespace`), the namespaces of the
C# and XAML files, `app.name` in the two `Resources.resw`, `Title` in `MainWindow.xaml`, `AppFolder` in
`Settings/SettingsStore.cs` and the `BODYSHELL_DATA_DIR` variable. The icon is `Assets/Icons/bodyshell.ico` (the
`.exe` and the window) and `bodyshell.png` (the title bar and the About page).

| To change | Where |
| --- | --- |
| Copyright holder | `LICENSE` |
| Version | `<Version>` in `Directory.Build.props` (shown on the About page) |
| Window size at start | `AppWindow.Resize` in `MainWindow.xaml.cs` |

## Third-party licences

The template is under the MIT licence (`LICENSE`). Details are in `THIRD_PARTY_NOTICES.md`.

| Part | Licence |
| --- | --- |
| Windows App SDK, WinUI 3 | MIT |
| .NET | MIT |
| Segoe Fluent Icons (the icons of the pages) | font of Windows, not shipped with the app |
