# Slint base

What every Slint component stands on: the Fluent palette in light and dark (ui/theme.slint, filled from src/theme.rs), the focus ring, the page frame and its section titles, ui/components.slint that exports them all, and the translation code with its French catalogue. It reads no setting of the template.

## Installing

```bash
npx create-bodyshell add base                 # in a project made by create-bodyshell (slint)
npx create-bodyshell add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/slint/base.json   # in any slint =1.19.1 project
```

## What it brings

- `ui/theme.slint`
- `ui/components.slint`
- `ui/components/focus-ring.slint`
- `ui/components/layout.slint`
- `src/theme.rs`
- `src/i18n.rs`
- the crate `serde` 1 (derive)
- the crate `log` 0.4
- 0 texts in `locales/fr/LC_MESSAGES/{slug}.po`
