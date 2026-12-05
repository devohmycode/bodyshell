# Bodyshell

Notes for coding agents working on this app. It was started from the `slint` template of create-bodyshell: a Rust
app whose interface is written in Slint's `.slint` language. [README.md](README.md) says everything at length; this
file is the short version.

## Commands

```bash
cargo fetch                    # once: downloads the dependencies
cargo run                      # runs the app (debug)
npx create-bodyshell verify    # after every change: cargo test, colour contrast
```

There is no live reload in the app: stop and run `cargo run` again after a change. `build.rs` compiles the `.slint`
files, so a mistake in them shows as a build error with its file and line.

`verify` runs the checks that `bodyshell.json` lists (`cargo test`: settings, palette, translations, and the interface
driven headless with Slint's testing backend) then checks that every text stays readable on what it stands on. A
change is done when it passes; `--json` gives its result to a program.

## Where things are

- Window, title bar, navigation pane: `ui/app.slint`, `ui/shell/`. The pages' list and what Rust shares with the
  interface: the `Page` enum and the `AppState` global in `ui/state.slint`. Pages: `ui/pages/`.
- Base components (buttons, fields, toggles, select, slider, list, tabs, table, menu, tooltip, dialogs, toast, alert,
  badge, empty state, cards, separator, collapsible): `ui/components/`, all imported from `ui/components.slint`.
- Colours: the `Palette` structure in `src/theme.rs` (`light()`, `dark()`), handed to the `Theme` global of
  `ui/theme.slint`, which also holds the accent, the radii, the heights and the text sizes. `docs/tokens.md` lists
  each colour with its role and the pairs that must stay readable; `tokens.json` holds the same for tools.
- Settings and their file `settings.toml`: `src/settings.rs`; applied and saved in `src/app.rs` (`wire`, `apply`).
- Every text, in English and French: written in English in the `.slint` files with `@tr("…")`, its French in
  `locales/fr/LC_MESSAGES/bodyshell.po`; `src/i18n.rs` holds the tests that keep both in step.
- What depends on the system (winit backend, materials, shadow, dark frame, icon): `src/platform.rs`; why, in
  `docs/window-trial.md`.
<!-- @bodyshell:if gallery -->
- The Components page, which shows every component: `ui/pages/gallery.slint`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows is a `@tr("…")` in a `.slint` file and has its French in the `.po` catalogue; never
   a text shown without `@tr`. `cargo test` fails when one is missing or unused.
2. Colours come from `Theme.c.<colour>` and `Theme.accent`, never a colour written in a component. A new text on a
   background must stay readable: `verify` fails below 3:1 for the pairs of `docs/tokens.md`.
3. A new component works with the keyboard as with the mouse (a `FocusScope`, Space or Enter, arrows for a choice)
   and carries its `accessible-role` and `accessible-label`: the tests find elements by them.
4. Settings live in Rust (`src/settings.rs`): the interface reads them from `AppState` and asks for a change through
   its callbacks; `src/app.rs` applies and saves.
5. Slint is pinned (`=1.19.1`) with `slint-build` and `i-slint-backend-testing`: upgrade the three together.
6. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
7. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Languages](README.md#languages).
- A component: [Components](README.md#components).
- The app's name: [Renaming the application](README.md#renaming-the-application).
- Slint's licence and its About page condition: [Licence](README.md#licence).
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
