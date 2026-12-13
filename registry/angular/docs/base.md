# Angular base

What every Angular component stands on: the colour tokens in light and dark with the Tailwind CSS 4 theme that names them, the borders, animations and reduced motion the components take for granted, the ids that tie a label to what it names, and the English and French catalogues the components' texts go into.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (angular)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/angular/base.json   # in any @angular/core ^22.3.0 project
```

## What it brings

- `src/components/ui/theme.css`
- `src/components/ui/lib/id.ts`
- `src/i18n/en.ts`
- `src/i18n/fr.ts`
- the npm package `tw-animate-css` 1.4.0
