# Bodyshell

Notes for coding agents working on this app. It was started from the `gpui` template of create-bodyshell: a Rust
app on GPUI. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
cargo fetch                    # once: downloads the dependencies
cargo run                      # runs the app (debug)
npx create-bodyshell verify    # after every change: cargo test, colour contrast
```

There is no live reload: stop and run `cargo run` again after a change.

`verify` runs the checks that `bodyshell.json` lists (`cargo test`: palette, settings, themes, slider and
translations) then checks that every text stays readable on what it stands on. A change is done when it passes;
`--json` gives its result to a program.

## Where things are

- Colours: the `Palette` structure in `src/theme.rs`, with the light, dark and black palettes, the radii and the
  heights. `docs/tokens.md` lists each colour with its role, its values and the pairs that must stay readable;
  `tokens.json` holds the same for tools.
- Theme folders (`theme.toml`, colours replaced without recompiling): `src/themes.rs`, `docs/themes.md`.
- Every text, in English and French: written in English in the code through `tr("…")`, with its French in
  `locales/fr.toml`; `src/i18n.rs`. Two tests in `cargo test` keep both in step.
- Window, title bar, navigation pane and the pages' list: `src/app.rs`. Pages: `src/pages/`.
- Controls: `src/controls/`, one file per base component, declared in `src/controls.rs`. They stand on a base that
  reads no setting: `theme.rs`, `accent.rs`, `i18n.rs`, the `Ui` state of `controls.rs` and the helpers `common.rs`,
  `keys.rs`, `tone.rs` and `heading.rs` (the settings reach the look through `theme::set_source`).
- Settings and their file `settings.toml`: `src/settings.rs`; the Appearance page: `src/pages/appearance.rs`.
- What depends on the system (materials, animations, dark frame): `src/platform.rs`. Accent: `src/accent.rs`.
<!-- @bodyshell:if gallery -->
- The Components page, which shows every control: `src/pages/components.rs`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows goes through `tr("…")` (or `tr_with` for values) and has its French in
   `locales/fr.toml`; never a text shown without `tr`. `cargo test` fails when one is missing.
2. Colours come from the `Palette` fields (`p.text`, `p.card_bg`, `p.accent`…), never a written colour. A new text on
   a background must stay readable: `verify` fails below 3:1 for the pairs of `docs/tokens.md`.
3. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
4. Keep the template's shape: one page per file in `src/pages/`, one control per file in `src/controls/`, declared
   and re-exported in `src/controls.rs` (what several controls share has a file of its own there too); controls are
   functions that take the palette, the state kept by the caller.
5. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Languages](README.md#languages).
- A control: [Components](README.md#components).
- The app's name: [Renaming the application](README.md#renaming-the-application).
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
