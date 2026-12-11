# Bodyshell

Notes for coding agents working on this app. It was started from the `egui` template of create-bodyshell: a Rust
desktop app on egui and eframe. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
cargo fetch                    # once: downloads the dependencies
cargo run                      # runs the app (debug)
npx create-bodyshell verify    # after every change: cargo test, colour contrast
```

There is no live reload: stop and run `cargo run` again after a change.

`verify` runs the checks that `bodyshell.json` lists (`cargo test`: palette, accent, settings, translations, and the
interface driven without a window) then checks that every text stays readable on what it stands on. A change is done
when it passes; `--json` gives its result to a program.

Never check the interface by looking at a window: the tests drive it with egui's own harness, `egui_kittest`
(`launch` in the tests of `src/app.rs` starts the whole app; a widget is found by its role and its name, clicked,
focused, or given keys). The harness fails on a control without a name and on a character the fonts cannot draw.

## Where things are

- The shell (title bar, navigation pane, the page's sheet, the window's edges), the list of pages (`Page`) and the
  settings applied and saved (`Shell::change`): `src/app.rs`. Pages: `src/pages/`, one file each.
- Colours: the `Palette` structure of `src/theme.rs`, in light and in dark, the shades of the accent (`Accent`), the
  sizes, and the style given to egui's own widgets (`restyle`). `docs/tokens.md` lists each colour with its role and
  the pairs that must stay readable; `tokens.json` holds the same for tools.
- The template's own widgets (page pieces, filled buttons, switch, tabs, list, note, dialog), one file per component
  in `src/widgets/`, declared and re-exported by `src/widgets.rs`. The app's mark: `mark` in `src/app.rs`.
  Icons, drawn with lines: `src/icons.rs`.
- Every text, in English and French: written in English in the code through `tr("…")`, with its French in
  `locales/fr.toml`; `src/i18n.rs`. Two tests in `cargo test` keep both in step.
- Settings and their file `settings.toml`: `src/settings.rs`; the Appearance page: `src/pages/appearance.rs`.
- Window options, the app's name and icon: `src/main.rs`.
<!-- @bodyshell:if gallery -->
- The Components page, which shows every widget: `src/pages/gallery.rs`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows goes through `tr("…")` (or `tr_with` for values) and has its French in
   `locales/fr.toml`; never a text shown without `tr`. `cargo test` fails when one is missing or left over.
2. Colours come from the look a page is given (`look.p.text`, `look.p.surface`, `look.accent.fill`…), never a
   written colour, and egui's widgets take theirs from the style of `src/theme.rs`. A new text on a background must
   stay readable: `verify` fails below 3:1 for the pairs of `docs/tokens.md`.
3. Every control has a role and a name (a text, `accessible_name`, `labelled_by` or `widget_info`), and works with
   the keyboard as with the mouse; a test drives it with both.
4. egui draws again at each frame: what must last goes in `Shell`, in a page's `State` or with the caller (a
   widget's passing state may live in egui's memory, as the dialog's does). Never call `request_repaint` at every
   frame: the app must rest when nothing changes.
5. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
6. Keep the template's shape: one page per file in `src/pages/`, widgets as functions of `src/widgets/` that take
   the `Ui` and the look, one file per component, declared by its `mod` and `pub use`
   lines in `src/widgets.rs`. Upgrade `eframe`, `egui_extras` and `egui_kittest` together: all three are pinned to the same version.
7. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Languages](README.md#languages).
- A widget: [Components](README.md#components).
- The app's name: [Renaming the application](README.md#renaming-the-application).
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
