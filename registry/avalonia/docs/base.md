# Avalonia base

What every component reads: the Soft theme's colours and what the controls share (Styles/Soft.axaml), the icons (Styles/Icons.axaml), reduced motion and the window zoom every window follows (Motion, UiZoom), and the texts in English and French with the code that reads them (Localizer).

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (avalonia)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/avalonia/base.json   # in any Avalonia [12.1.4,13.0.0) project
```

## What it brings

- `Styles/Soft.axaml`
- `Styles/Icons.axaml`
- `Services/Localizer.cs`
- `Services/AppLog.cs`
- `Services/Motion.cs`
- `Services/UiZoom.cs`
- 0 texts in `Assets/i18n/en.json`
- 0 texts in `Assets/i18n/fr.json`
