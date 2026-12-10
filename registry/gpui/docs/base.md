# gpui base

What every gpui component stands on: the Fluent palette and its radii, the dress it lends gpui-component's own controls, the accent, the translation code, and the controls' shared state and helpers (focus ring, cursor keys, tones, page headings). It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (gpui)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui/base.json   # in any gpui-kit 0.12.0 project
```

## What it brings

- `src/theme.rs`
- `src/accent.rs`
- `src/i18n.rs`
- `src/controls.rs`
- `src/controls/common.rs`
- `src/controls/keys.rs`
- `src/controls/tone.rs`
- `src/controls/heading.rs`
- the crate `serde` 1 (derive)
- the crate `toml` 0.9
- the crate `log` 0.4
- 0 texts in `locales/fr.toml`
