# gpui-ce base

What every gpui-ce component stands on: the palette, the style and the glasses, the accent, the translation code, and the controls' shared state and helpers (focus ring, what the Tab key reaches, cursor keys, tones, page headings, islands). It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (gpui-ce)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/gpui-ce/base.json   # in any gpui_ce_kit 0.3.0 project
```

## What it brings

- `src/theme.rs`
- `src/accent.rs`
- `src/i18n.rs`
- `src/controls.rs`
- `src/controls/common.rs`
- `src/controls/focus.rs`
- `src/controls/keys.rs`
- `src/controls/tone.rs`
- `src/controls/heading.rs`
- `src/controls/island.rs`
- the crate `serde` 1 (derive)
- the crate `toml` 0.9
- the crate `log` 0.4
- 0 texts in `locales/fr.toml`
