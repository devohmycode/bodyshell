# Ratatui base

What every Ratatui component stands on: the palette in light and dark with its 256-colour, 16-colour and NO_COLOR fallbacks and the styles drawn with it, the Unicode and ASCII symbols, text measured in terminal columns, the translation code, and the keys and test helpers the components share. It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (ratatui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/ratatui/base.json   # in any ratatui 0.30.2 project
```

## What it brings

- `src/theme.rs`
- `src/symbols.rs`
- `src/text.rs`
- `src/i18n.rs`
- `src/components/mod.rs`
- the crate `toml` 1.2.3
- 0 texts in `locales/fr.toml`
