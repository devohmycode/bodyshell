# Bodyshell

Notes for coding agents working on this app. It was started from the `zgx` template of create-bodyshell: a Rust
host and an interface written in Luau. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
cargo fetch                    # once: downloads the dependencies
cargo run                      # starts the app; the console shows script errors and warnings
npx create-bodyshell verify    # after every change: cargo check, messages, colour contrast
```

Live reload: save a file under `ui/` while the app runs and the window reloads at once, keeping its state. Only
`src/` (the Rust host) needs a new `cargo run`.

`verify` runs the checks that `bodyshell.json` lists (`cargo check`, then `node scripts/check-messages.mjs`, which
compares the English and French messages), then checks that every text stays readable on what it stands on. A change
is done when it passes; `--json` gives its result to a program.

## Where things are

- Colour tokens: the themes `ui/ds/themes/zeron-dark.json` and `zeron-light.json`, and `ui/ds/tokens.luau`.
  `docs/tokens.md` lists each colour with its role, its values and the pairs that must stay readable; `tokens.json`
  holds the same for tools. The app's own optional palette: `ui/theme.luau`.
- Every text, in English and French: `ui/locales/en.json` and `ui/locales/fr.json`, read with `ui.t("app.…")`.
- Entry of the interface (sidebar, page card, title bar, router): `ui/app.luau`.
- Pages and navigation: `ui/pages/` (one file per page), the list of pages and their groups in `ui/shell/pages.luau`,
  the page shown in `ui/shell/nav.luau`.
- Controls: the design system, `local ds = require("@ds")`, in `ui/ds/`.
- Settings: the Appearance page `ui/pages/appearance.luau`, mode and language in `ui/shell/prefs.luau`, remembered
  with `ui.persist`.
- The Rust host (window, fonts, actions the scripts call): `src/main.rs`.
<!-- @bodyshell:if gallery -->
- The component gallery, one page per component: `ui/pages/` (`buttons.luau`, `text_field.luau`…), with
  `ui/pages/kit.luau` for what they share.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows is a message of `ui/locales/en.json` and `ui/locales/fr.json`, in both languages,
   read with `ui.t("…")`; never a literal in a page.
2. Colours come from the theme's tokens, written `"$name"` in a style (`bg = "$surface.raised"`); never a written
   colour or spacing. A new text on a background must stay readable: `verify` fails below 3:1 for the pairs of
   `docs/tokens.md`.
3. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
4. Keep the template's shape: one page per file in `ui/pages/`, listed in `ui/shell/pages.luau`; components come
   from `ds`, not rebuilt by hand.
5. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Translations](README.md#translations).
- A control: [Components](README.md#components).
- The app's name: [Renaming the app](README.md#renaming-the-app).
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
