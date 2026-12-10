# Dioxus base

What every Dioxus component stands on: the theme's colours (src/styles/theme.css) and the rules the components share (src/styles/components.css), src/components/mod.rs that declares them and gathers their style sheets, the icons, the keys that move a choice among items, a page's header and section titles, and the translation code with its French catalogue. It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (dioxus)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/dioxus/base.json   # in any dioxus =0.7.10 project
```

## What it brings

- `src/components/mod.rs`
- `src/components/icons.rs`
- `src/components/keys.rs`
- `src/components/layout.rs`
- `src/styles/theme.css`
- `src/styles/components.css`
- `src/i18n.rs`
- the crate `tokio` 1 (time)
- the crate `serde` 1 (derive)
- the crate `toml` 0.9
- 0 texts in `locales/fr.toml`
