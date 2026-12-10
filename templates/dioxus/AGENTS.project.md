# Bodyshell

Notes for coding agents working on this app. It was started from the `dioxus` template of create-bodyshell: a Rust
desktop app on Dioxus 0.7, whose interface is HTML and CSS written in `rsx!`, shown in the system's web view.
[README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
cargo fetch                    # once: downloads the dependencies
cargo run                      # runs the app (debug); right-click > Inspect opens the web view's developer tools
npx create-bodyshell verify    # after every change: cargo test, colour contrast
```

There is no live reload with plain `cargo`: stop and run `cargo run` again after a change. The `dx` CLI is not
needed; the style sheets are read into the binary with `include_str!`.

`verify` runs the checks that `bodyshell.json` lists (`cargo test`: settings file, accent colour, keys of the list, the
tabs, the select, the menu and the table, translations) then checks that every text stays readable on what it stands on. A change is done when it
passes; `--json` gives its result to a program.

## Where things are

- Colours: CSS custom properties in `src/styles/theme.css` (light on `:root`, dark on `:root.dark`), the Vue
  template's tokens. `docs/tokens.md` lists each with its role, its values and the pairs that must stay readable;
  `tokens.json` holds the same for tools.
- Layout and look: `src/styles/shell.css` (title bar, pane, pages, frosted veil); each component's style sheet beside
  it in `src/components/`, and what they share in `src/styles/components.css`.
- Every text, in English and French: written in English in the code through `tr("…")`, with its French in
  `locales/fr.toml`; `src/i18n.rs`. Two tests in `cargo test` keep both in step.
- Window, title bar, navigation pane and the pages' list: `src/app.rs`. Pages: `src/pages/`.
- Components (`rsx!`) and icons: `src/components/`.
<!-- @bodyshell:if glass -->
- Liquid glass: `src/components/glass/`, each component inside a `GlassStage`; the WebGL2 engine and each
  component's motion in JavaScript in `src/components/glass/js/`, put in the page's head as the global `Glass`;
  the look in `src/styles/glass.css` ([Liquid glass](README.md#liquid-glass)).
<!-- @bodyshell:end -->
- Settings and their file `settings.toml` (the `SETTINGS` signal): `src/settings.rs`; the Appearance page:
  `src/pages/appearance.rs`. Theme class and accent colour: `src/theme.rs`.
<!-- @bodyshell:if gallery -->
- The Gallery page, which shows every component: `src/pages/gallery.rs`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass && gallery -->
- The Glass page, every glass component on its stage after the lens settings: `src/pages/glass.rs`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows goes through `tr("…")` (or `tr_with` for values) and has its French in
   `locales/fr.toml`; never a text shown without `tr`. `cargo test` fails when one is missing or left over. One
   English text has one French text everywhere: when a word needs two, write two English texts.
2. Colours come from the tokens (`hsl(var(--fg))`, `hsl(var(--panel) / 72%)`…), never a written colour. A new text
   on a background must stay readable: `verify` fails below 3:1 for the pairs of `docs/tokens.md`.
3. A control is a native element or carries its ARIA role and its keys: it must work with the keyboard as with the
   mouse.
4. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
5. Keep the template's shape: one page per file in `src/pages/`, components in `src/components/` that take their
   value and a callback, the state kept by the caller; saved settings change through `settings::update`.
6. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Languages](README.md#languages).
- A component: [Components](README.md#components).
- The app's name: [Renaming the application](README.md#renaming-the-application).
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
