# Ink base

What every Ink component stands on: the palette in light and dark with its 256-colour, 16-colour and NO_COLOR fallbacks and the looks drawn with it, the Unicode and ASCII symbols with text cut to a width, the English and French catalogues with the function that reads them, and the context that gives them to the components, with a text in a colour of the palette and a framed box. It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (ink)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ink/base.json   # in any ink ^8.0.0 project
```

## What it brings

- `src/ui.tsx`
- `src/theme/palette.ts`
- `src/theme/light.json`
- `src/theme/dark.json`
- `src/theme/symbols.ts`
- `src/i18n/index.ts`
- `src/i18n/en.ts`
- `src/i18n/fr.ts`
- the npm package `react` ^19.3.1
