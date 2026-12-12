# OpenTUI base

What every OpenTUI component stands on: the palette in light and dark with its 256-colour, 16-colour and NO_COLOR fallbacks and the looks drawn with it, the Unicode and ASCII symbols with text cut or wrapped to a width, the English and French catalogues with the function that reads them, the keys a component reads while it has the focus, and the context that gives the theme, the symbols and the texts to the components, with a text in a colour of the palette, a framed box and a rule. It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (opentui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/opentui/base.json   # in any @opentui/core 0.9.13 project
```

## What it brings

- `src/ui.tsx`
- `src/keys.ts`
- `src/theme/palette.ts`
- `src/theme/light.json`
- `src/theme/dark.json`
- `src/theme/symbols.ts`
- `src/i18n/index.ts`
- `src/i18n/en.ts`
- `src/i18n/fr.ts`
- the npm package `@opentui/react` 0.9.13
- the npm package `react` 19.3.1
