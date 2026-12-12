# Textual base

What every Textual component stands on: the palette in light and dark as Textual themes, with its 256-colour, 16-colour and NO_COLOR fallbacks, the Unicode and ASCII symbols, the translation code with its catalogues, and the components' package with its stylesheet and the keys they tell the status bar. It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (textual)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/textual/base.json   # in any textual >=8.2.8,<8.3 project
```

## What it brings

- `src/{snake}/theme.py`
- `src/{snake}/palette/light.json`
- `src/{snake}/palette/dark.json`
- `src/{snake}/symbols.py`
- `src/{snake}/i18n.py`
- `src/{snake}/components/__init__.py`
- `src/{snake}/components/hints.py`
- `src/{snake}/components/components.tcss`
- 0 texts in `src/{snake}/locales/en.toml`
- 0 texts in `src/{snake}/locales/fr.toml`
