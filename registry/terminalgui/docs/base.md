# Terminal.Gui base

What every Terminal.Gui component stands on: the palette in light and dark with its 16-colour and NO_COLOR fallbacks and the attributes drawn with it, the Unicode and ASCII symbols, the translation code, and what the components share (boxes, wrapped text, text in terminal columns, the keys). It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (terminalgui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/terminalgui/base.json   # in any Terminal.Gui [2.6.0,2.7.0) project
```

## What it brings

- `Theming/Theme.cs`
- `Theming/Palette.cs`
- `Theming/Symbols.cs`
- `Theming/light.json`
- `Theming/dark.json`
- `Platform/ColorDepth.cs`
- `Localization/I18n.cs`
- `Components/Controls.cs`
- `Components/TextTools.cs`
- `Components/Paragraph.cs`
- 0 texts in `Locales/en.json`
- 0 texts in `Locales/fr.json`
