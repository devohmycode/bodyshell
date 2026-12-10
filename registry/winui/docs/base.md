# WinUI base

What every component reads: the theme's colours and the styles of a page (Styles/Theme.xaml), the accent (AccentService), and the texts in English and French with the code that reads them (Localizer, LocalizedPage).

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (winui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/winui/base.json   # in any Microsoft.WindowsAppSDK [2.7.0,3.0.0) project
```

## What it brings

- `Styles/Theme.xaml`
- `Services/AccentService.cs`
- `Services/Localizer.cs`
- `Views/LocalizedPage.cs`
- 0 texts in `Strings/en-US/Resources.resw`
- 0 texts in `Strings/fr-FR/Resources.resw`
