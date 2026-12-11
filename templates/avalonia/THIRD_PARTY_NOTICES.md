# Third-party notices

This template is MIT-licensed (see `LICENSE`). It reuses code from Filee and redistributes the components below. Each
one stays under its own licence.

## Source code reused from Filee

| Component | Licence | Project |
|---|---|---|
| Filee (theme and appearance services) | MIT, Copyright (c) 2026 Myeonggu Kim (KnifeLemon) and Filee contributors | https://github.com/KnifeLemon/Filee |

Files taken from Filee, renamed and trimmed: `Styles/Soft.axaml` and the controls' looks split from it (the other
files of `Styles/` but `FileIcons.axaml`), `Styles/Icons.axaml`, `Services/SoftPalette.cs`,
`Services/MaterialYouPalette.cs`, `Services/ThemeService.cs`, `Services/Motion.cs`, `Services/UiZoom.cs`,
`Services/AppFontCollection.cs`, `Services/SystemUiFontCollection.cs`, `Controls/SmoothScroll.cs`,
`Settings/CustomTheme.cs`, `ViewLocator.cs`, the layout of `Views/MainWindow.axaml` and of
`Views/Pages/AppearancePage.axaml`, and `docs/CUSTOM-THEMES.md`. Filee's MIT notice is kept in `LICENSE`.

## Libraries (NuGet)

| Component | Licence | Project |
|---|---|---|
| Avalonia, Avalonia.Desktop, Avalonia.Themes.Fluent, Avalonia.Controls.ColorPicker | MIT | https://github.com/AvaloniaUI/Avalonia |
| CommunityToolkit.Mvvm | MIT | https://github.com/CommunityToolkit/dotnet |
| SkiaSharp, HarfBuzzSharp (pulled in by Avalonia) | MIT | https://github.com/mono/SkiaSharp |
| Avalonia.Headless (the tests only) | MIT | https://github.com/AvaloniaUI/Avalonia |
| The Inter font in Avalonia.Fonts.Inter, pulled in by Avalonia.Headless (the tests only) | SIL Open Font License 1.1 | https://github.com/rsms/inter |
| xunit.v3 4.0.4 and its parts (the tests only) | Apache-2.0, Copyright (c) .NET Foundation | https://github.com/xunit/xunit |
| Microsoft.Testing.Platform, which xunit.v3 runs on (the tests only) | MIT, Copyright (c) Microsoft Corporation | https://github.com/microsoft/testfx |

## Icons

| Component | Licence | Project |
|---|---|---|
| Material Design Icons (the `Icon.*` geometries in `Styles/Icons.axaml`) | Apache-2.0 | https://github.com/Templarian/MaterialDesign |
| Lucide (`Icon.ThemeSystem`, `Icon.ThemeLight`, `Icon.ThemeDark`) | ISC | https://github.com/lucide-icons/lucide |

<!-- @bodyshell:if files -->
The `FileIcon.*` geometries of the file browser (`Styles/FileIcons.axaml`) are also Material Design Icons, taken from
the `@mdi/js` 7.4.47 package (Apache-2.0).
<!-- @bodyshell:end -->

## Fonts

| Component | Licence | Project |
|---|---|---|
| Noto Sans Regular, Medium, Bold (`src/Bodyshell/Assets/Fonts`) | SIL Open Font License 1.1 (`Assets/Fonts/OFL.txt`) | https://github.com/notofonts/latin-greek-cyrillic |

## Example theme

| Component | Licence | Project |
|---|---|---|
| Nord palette (`docs/themes/nord.json`, adapted by Filee) | MIT, Copyright (c) 2016-present Sven Greb | https://github.com/nordtheme/nord |

The Nord example is an application-specific adaptation, not an official port: its status colours were adjusted by
Filee for readability on the example surfaces.
