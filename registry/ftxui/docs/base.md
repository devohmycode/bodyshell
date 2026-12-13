# FTXUI base

What every FTXUI component stands on: the palette in light and dark with its 256-colour, 16-colour and NO_COLOR fallbacks and the styles drawn with it, the Unicode and ASCII symbols, text measured in terminal columns, the boxes and the scrolled area the components draw with, the keys they share, the translation code with its English and French catalogues, and cmake/Components.cmake, which builds them into a target. It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (ftxui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ftxui/base.json   # in any ftxui 7.0.3 project
```

## What it brings

- `cmake/Components.cmake`
- `cmake/Palette.cmake`
- `src/theme/theme.hpp`
- `src/theme/theme.cpp`
- `src/theme/symbols.hpp`
- `src/theme/light.json`
- `src/theme/dark.json`
- `src/text.hpp`
- `src/text.cpp`
- `src/elements.hpp`
- `src/elements.cpp`
- `src/components/keys.hpp`
- `src/i18n/text.hpp`
- `src/i18n/i18n.hpp`
- `src/i18n/i18n.cpp`
- `src/i18n/en.hpp`
- `src/i18n/fr.hpp`
