# Bodyshell

Notes for coding agents working on this app. It was started from the `gpui-ce` template of Bodyshell by
create-bodyshell. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
cargo fetch                    # once, to download the crates (the first build takes a few minutes)
cargo run                      # the app
npx create-bodyshell verify    # after every change: cargo test, then colour contrast
powershell -ExecutionPolicy Bypass -File installer/build.ps1    # the installer for Windows; needs NSIS
bodyshell --mcp                # the app's MCP server (stdio, no window); for Claude Code:
claude mcp add bodyshell -- "C:\path\to\bodyshell.exe" --mcp
```

`verify` runs `cargo test`, which also checks that every text has its French, then checks that every text stays
readable on what it stands on and that every edge can be seen (`docs/tokens.md`, 3:1 at least). A change is done when
it passes; `--json` gives its result to a program.

## Where things are

- Colours: the `Palette` structure in `src/theme.rs`, light and dark. `docs/tokens.md` lists each one with its role,
  its values and the pairs that must stay readable; `tokens.json` holds the same for tools. Theme folders (colours,
  shapes, fonts): `src/themes.rs`, `docs/themes.md`. `src/legible.rs` raises the faint colours of a theme and tests
  the contrasts of every theme of the library.
- Every text, in English and French: written in English through `tr(...)` in the code, its French in
  `locales/fr.toml`; `src/i18n.rs`.
- Pages and navigation: `src/pages/`, `Page` and `Shell::page_body` in `src/app.rs`.
- Controls: `src/controls/`, one file per base component, declared in `src/controls.rs`. They stand on a base that
  reads no setting: `theme.rs`, `accent.rs`, `i18n.rs`, the `Ui` state of `controls.rs` and the helpers `common.rs`,
  `focus.rs`, `keys.rs`, `tone.rs`, `heading.rs` and `island.rs` (the settings reach the look through `theme::set_source`). Settings: `src/settings.rs`. Window and title bar: `src/app.rs`, `src/chrome.rs`.
- The user layer and its MCP server: `src/custom/`, `docs/customization.md`, the skill `skills/bodyshell-customize/`.
- The command palette (Ctrl+K), and the words that lead to each page and action: `src/command_palette.rs`. The keyboard
  shortcuts: `src/custom/keys.rs`, and `src/pages/shortcuts.rs`, where the person changes them.
<!-- @bodyshell:if agents -->
- AI agents pages: `src/pages/agents.rs` (their demonstration state), `chat.rs`, `orchestration.rs`, `compare.rs`,
  `browser.rs`, `providers.rs`, `plugins.rs`; components in `src/ai/`, one file each, declared in `src/ai/mod.rs`
  (`look.rs` holds what they share).
- HTML artifacts: `src/artifacts/`, `src/pages/artifacts.rs` and `src/pages/artifacts/`.
- Plugins an agent writes for the app: `src/plugins/`, `src/custom/plugins.rs`, `examples/plugins/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The Components and Frosted glass pages: `src/pages/components.rs`, `src/pages/glass.rs`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## The user layer: where the line is

The person who uses the app, or an AI agent working for them, changes the app without touching its code: colours,
shapes and fonts, the navigation pane, keyboard shortcuts, words in English and French
<!-- @bodyshell:if agents -->
and plugins
<!-- @bodyshell:end -->
live in plain files in `<settings folder>/custom/`.

- A change for the person who uses the app goes through the app's MCP server (`bodyshell --mcp`) and the skill
  `skills/bodyshell-customize/`: validated, journaled in `custom/.history/` and undoable. Start with `ui_describe`.
- A change to the app's code (a new page, a control, the defaults) follows these notes.
- While the server is there, never edit the person's `custom/` files by hand: a hand edit is not journaled.

## Rules

1. Every text the interface shows goes through `tr(...)` and has its French in `locales/fr.toml`; never a literal
   in a control or a page. `cargo test` lists what is missing.
2. Colours come from the `Palette` fields, never a written colour. A new text on a background must stay readable,
   and the edge of a new control be seen: `verify` fails below 3:1 for what `docs/tokens.md` lists.
3. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
4. Keep the template's shape: one page per file in `src/pages/`, one control per file in `src/controls/`, declared
   and re-exported in `src/controls.rs` (what several controls share has a file of its own there too).
5. Run `npx create-bodyshell verify` before saying a change is done.
6. A module of the template that this project left out comes in with `npx create-bodyshell add <module>`, which
   merges the template's code with `git apply --3way`: commit your work first.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- A control: [Components](README.md#components).
- The look: [Theme](README.md#theme), [Appearance settings](README.md#appearance-settings) and `docs/tokens.md`.
- A language: [Languages](README.md#languages).
- What an AI agent can change: [Customizations by an AI agent](README.md#customizations-by-an-ai-agent).
- The app's name: [Renaming the application](README.md#renaming-the-application).
- The installer: [Windows installer](README.md#windows-installer), `installer/`.
<!-- @bodyshell:if agents -->
- The AI agents pages: [AI agents](README.md#ai-agents).
- Artifacts: [HTML artifacts](README.md#html-artifacts).
<!-- @bodyshell:end -->
