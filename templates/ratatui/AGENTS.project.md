# Bodyshell

Notes for coding agents working on this app. It was started from the `ratatui` template of create-bodyshell: a Rust
terminal app on Ratatui and crossterm. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
cargo fetch                    # once: downloads the dependencies
cargo run                      # runs the app in this terminal (q quits)
npx create-bodyshell verify    # after every change: cargo test, colour contrast
```

`verify` runs the checks that `bodyshell.json` lists (`cargo test`: rendering on Ratatui's `TestBackend`, keys,
settings, palette, translations) then checks that every text stays readable on what it stands on. A change is done
when it passes; `--json` gives its result to a program.

Never drive the interface by looking at a real terminal: the tests draw it on `TestBackend` (`app::tests::draw`
returns the screen as rows of text) and press keys with `App::on_key`.

## Where things are

- The shell (header, navigation pane, status bar, help, dialogs, toasts) and the keys, mouse and time that move it:
  `src/app.rs`, with the list of pages (`Page`). The event loop and the terminal taken and given back: `src/main.rs`,
  `src/terminal.rs` (which also reads `NO_COLOR`, `COLORTERM`, `WT_SESSION`, `TERM`, the locale and `COLORFGBG`).
- Pages: `src/pages/`, one file each; `src/pages/mod.rs` holds `Doc`, the column of items a page lays out, and the
  dispatch of keys and clicks to the page on screen.
- Components: `src/components/`, one file each, a state with `handle(key)` and `render` or `line`.
- Colours: the `Palette` of `src/theme.rs` (light and dark in truecolor, their 256-colour and 16-colour fallbacks) and
  the styles of `Theme`. `docs/tokens.md` lists each colour with its role and the pairs that must stay readable;
  `tokens.json` holds the same for tools. Drawing characters, Unicode and ASCII: `src/symbols.rs`.
- Every text, in English and French: written in English in the code through `tr("…")`, with its French in
  `locales/fr.toml`; `src/i18n.rs`. Two tests in `cargo test` keep both in step.
- Settings and their file `settings.toml`: `src/settings.rs`; the Appearance page: `src/pages/appearance.rs`.
<!-- @bodyshell:if gallery -->
- The Components page, which shows the nine base components: `src/pages/components.rs`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if agents -->
- The Agent page: `src/pages/agent.rs` (layout, keys, mouse, hints). Its eleven components, the conversation's data
  and events (`events.rs`, with the pure `Conversation::apply`) and the demo's script and player (`demo.rs`):
  `src/agent/`. A real agent plugs in through the `Source` trait (`src/agent/mod.rs`) in place of the demo.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows goes through `tr("…")` (or `tr_with` for values) and has its French in
   `locales/fr.toml`; never a text shown without `tr`. `cargo test` fails when one is missing or left over.
2. Colours and emphasis come from `Theme` (`t.text()`, `t.muted()`, `t.accent()`, `t.selected(focused)`…), never a
   written colour, so that the 256-colour, 16-colour and `NO_COLOR` fallbacks keep working. Characters that are not
   ASCII come from `t.sym`, so that the ASCII choice keeps working.
3. The shell must fit in 80 × 24 and stay usable down to 60 × 20: the tests of `src/app.rs` check both.
4. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
5. Keep the template's shape: one page per file in `src/pages/`, one component per file in `src/components/`, the
   state kept by the caller or the component, never in a global.
6. Run `npx create-bodyshell verify` before saying a change is done.
<!-- @bodyshell:if agents -->
7. The Agent page's components draw the state they are given and never call a model; the conversation changes only
   through events (`Conversation::apply`), so that a test can play any exchange without a clock or a terminal.
<!-- @bodyshell:end -->

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Translations](README.md#translations).
- A component: [Components](README.md#components).
- The app's name: [Renaming the app](README.md#renaming-the-app).
<!-- @bodyshell:if agents -->
- A real agent in place of the demo: [Plugging a real agent in](README.md#plugging-a-real-agent-in).
<!-- @bodyshell:end -->
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
- One component alone, the agent components too (`conversation`, `composer`…), comes in the same way with
  `npx create-bodyshell add <component>`: [Components one by one](README.md#components-one-by-one).
