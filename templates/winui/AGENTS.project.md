# Bodyshell

Notes for coding agents working on this app. It was started from the `winui` template of create-bodyshell. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
dotnet build                          # the app, not packaged: the .exe lands in src/Bodyshell/bin
dotnet run --project src/Bodyshell    # build and open it
node scripts/check-messages.mjs       # both languages have the same keys, every key the code names exists and is used
npx create-bodyshell verify           # after every change: build, then the texts
```

`verify` runs `dotnet build` and `node scripts/check-messages.mjs`, as `bodyshell.json` lists them. A change is done
when it passes, with no warning in the build; `--json` gives its result to a program. Windows and the .NET 10 SDK are
needed; Visual Studio is not.

## Where things are

- The window: `src/Bodyshell/MainWindow.xaml` (title bar, navigation pane, the page on screen); its pages are mapped
  by the `Tag` of their item in `MainWindow.xaml.cs`.
- Pages: `src/Bodyshell/Views/Pages/`, each deriving from `LocalizedPage` (`src/Bodyshell/Views/LocalizedPage.cs`).
- Every text, in English and French: `src/Bodyshell/Strings/en-US/Resources.resw` (the reference) and
  `src/Bodyshell/Strings/fr-FR/Resources.resw`, read by `src/Bodyshell/Services/Localizer.cs`.
- Theme, accent colour and window material: `src/Bodyshell/Services/ThemeService.cs` and `AccentService.cs`; the
  controls keep WinUI's own theme. The WinUI colours the texts use, written out, and the styles of a page:
  `src/Bodyshell/Styles/Theme.xaml`; the controls' looks: `src/Bodyshell/Styles/*.xaml`, merged in `App.xaml`.
  `docs/tokens.md` lists those colours with the pairs that must stay readable; `tokens.json` holds the same for tools.
- Settings: `src/Bodyshell/Settings/` (`settings.json` in `%APPDATA%\Bodyshell`, or `BODYSHELL_DATA_DIR`).
<!-- @bodyshell:if gallery -->
- The Components page, which shows the 24 base components in the theme: `src/Bodyshell/Views/Pages/ComponentsPage.xaml`;
  the controls WinUI lacks (`DataTable`, `ToastHost`, `EmptyState`): `src/Bodyshell/Controls/`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows is a key of both `Resources.resw` files: `{x:Bind Loc.Get('key')}` in XAML,
   `Loc["key"]` in C#; never a literal. A key cannot also be the group of other keys (`a.b` and `a.b.c`).
2. A page reads its texts again when the language changes: derive it from `LocalizedPage` and override
   `UpdateTexts()` with `Bindings.Update()`.
3. Colours come from WinUI's theme resources (`{ThemeResource …Brush}`), so that they follow the theme and the
   accent; never a written colour outside `Styles/Theme.xaml`.
4. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
5. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme).
- A component: [Components](README.md#components). Use WinUI's control first; write one only where WinUI has none.
- The appearance settings: [Appearance settings](README.md#appearance-settings).
- A language: [Languages](README.md#languages).
- The app's name: [Renaming the app](README.md#renaming-the-app).
