# Bodyshell

Notes for coding agents working on this app. It was started from the `avalonia` template of create-bodyshell.
[README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
dotnet restore                 # once
dotnet run --project src/<app> # starts the app; <app> is the project folder under src/
dotnet build                   # builds the solution
npx create-bodyshell verify    # after every change: build, messages, colour contrast
```

`verify` runs `dotnet build` and `node scripts/check-messages.mjs`, as `bodyshell.json` lists them, then checks that
every text stays readable on what it stands on. A change is done when it passes; `--json` gives its result to a
program. The message check needs Node.js 22 or newer.

## Where things are

Paths are relative to the app's project folder under `src/`.

- Colour tokens of the Soft theme, light and dark: `Styles/Soft.axaml`. `docs/tokens.md`, at the root of the
  project rather than under `src/`, lists each one with its role, its values and the pairs that must stay readable;
  `tokens.json`, beside it, holds the same for tools. Accent, radius and fonts: `Services/SoftPalette.cs`.
- Every text, in English and French: flat JSON files in `Assets/i18n/` (`en.json`, `fr.json`, and one pair per
  module); `Services/Localizer.cs` merges them. `node scripts/check-messages.mjs`, run from the root of the
  project, checks keys and placeholders.
- Pages and navigation: `Views/Pages/`, `ViewModels/Pages/`, `NavItem` entries in `ViewModels/MainWindowViewModel.cs`.
- Shell: `Views/MainWindow.axaml`. Settings: `Settings/AppSettings.cs`, `Settings/SettingsStore.cs`
  (`settings.json`), the Appearance page.
- Icons: `Styles/Icons.axaml`.
<!-- @bodyshell:if files -->
- The file browser: `Views/Pages/FilesPage.axaml`, `ViewModels/Pages/FilesPageViewModel.cs`, `Services/Files/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The Components page, which shows the 24 base components: `Views/Pages/ComponentsPage.axaml`; the components the
  template writes itself are in `Controls/` and `Views/` (README, Components).
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Modules and components

- A module of the template that this project left out comes in with `npx create-bodyshell add <module>`, which
  merges the template's code with `git apply --3way`: commit your work first.
- The template declares the 24 base components (`npx create-bodyshell list --components`); a project that lacks
  one gets it with `npx create-bodyshell add <name>`, and `npx create-bodyshell show <name>` prints its example.
- Use Avalonia's own control where it has one, dressed in `Styles/Soft.axaml` (what every control shares) and in a
  file of its own in `Styles/` for its look, which `App.axaml` includes after `Soft.axaml`; write a component only
  where it has none, in `Controls/`.

## Rules

1. Every text the interface shows is a message of `Assets/i18n/*.json`, in English and French; never a literal in
   XAML or C#. In XAML: `Text="{DynamicResource nav.home}"`; in C#: `loc["nav.home"]`.
2. Colours come from the theme's tokens, as `{DynamicResource SurfaceBrush}` and its siblings; never a written
   colour. A new text on a background must stay readable: `verify` fails below 3:1 for the pairs of
   `docs/tokens.md`.
3. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
4. Keep the template's shape: compiled bindings, an `ObservableObject` view model per page named `...PageViewModel`,
   one view per page in `Views/Pages/`, paired by `ViewLocator`.
5. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- The appearance settings: [Appearance settings](README.md#appearance-settings).
- A language: [Translations](README.md#translations).
- The app's name: [Renaming the app](README.md#renaming-the-app).
<!-- @bodyshell:if files -->
- The file browser: [File browser](README.md#file-browser).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The components: [Components](README.md#components).
<!-- @bodyshell:end -->
