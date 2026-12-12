# Bodyshell

Notes for coding agents working on this app. It was started from the `bubbletea` template of create-bodyshell: a
terminal app in Go on Bubble Tea, Bubbles and Lip Gloss. [README.md](README.md) says everything at length; this file
is the short version.

## Commands

```bash
go run .                       # runs the app in this terminal
go build ./... && go test ./...   # builds every package, then runs the tests
go vet ./...                   # Go's own checks; keep them clean
npx create-bodyshell verify    # after every change: go build ./..., go test ./..., colour contrast
```

`verify` runs the checks that `bodyshell.json` lists, then checks that every text of the palette stays readable on
what it stands on. A change is done when it passes; `--json` gives its result to a program.

## Where things are

- The shell (root model): header, navigation pane, content area, status bar, help, scrolling, mouse:
  `internal/ui/app.go`. The pages' list and order: `Pages()` in the same file.
- One model per page, implementing `Page` (`internal/ui/page.go`): `internal/ui/home.go`, `appearance.go`,
  `about.go`.
<!-- @bodyshell:if agents -->
- The Agent page: `internal/ui/agent.go`. Its parts in `internal/agent/`: the conversation as plain data
  (`agent.go`), the events and the pure `Apply` (`events.go`), one file per component, the demo's script and player
  (`demo.go`) and its clock (`clock.go`).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The Components page, which shows the nine base components: `internal/ui/gallery.go`.
<!-- @bodyshell:end -->
- What the pages share (settings, theme, texts, notification) and the app's name and version:
  `internal/ui/context.go`.
- Colours: `internal/theme/light.json` and `dark.json` (each colour in truecolor, 256 and 16 colours); styles built
  from them in `internal/theme/theme.go`; `docs/tokens.md` lists the pairs that must stay readable.
- Colour depth and symbols (Unicode or ASCII): `internal/theme/depth.go`, `symbols.go`; the variable that asks for
  ASCII: `env.go`.
- Settings and `settings.toml`: `internal/settings/settings.go`.
- Every text, in English and French: `internal/i18n/locales/en.json` and `fr.json`, and beside them the catalogues
  of a module or a component (`agents.en.json`, `agents.fr.json`), each text under its whole key.
- Base components: `internal/components/`.
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows goes through `c.T("key")` or `c.Tf("key", values…)`, with a literal key, and has
   its line in both `en.json` and `fr.json` (`internal/i18n/locales`); a key kept in a table goes through
   `i18n.Key("key")`. `go test ./...`
   fails when one is missing or unused.
2. Colours come from the theme's styles (`t.Text`, `t.Muted`, `t.Accent`, `t.Focus`, `t.Selected`…), never a
   written colour, so that the fallbacks and `NO_COLOR` keep working. Boxes and marks come from `t.Sym`, so that
   ASCII keeps working.
3. The app must fit in 80 × 24 and work down to 60 × 20: test new pages at those sizes (`checkSize` in
   `internal/ui/helpers_test.go`).
4. Keep the template's shape: one model per page, the keys handed down by the shell, settings changed through
   `c.Change`. Do not read the keyboard or the environment elsewhere.
5. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
6. Run `npx create-bodyshell verify` before saying a change is done.
<!-- @bodyshell:if agents -->
7. On the Agent page, change the conversation only through `agent.Apply` and `agent.Respond`, which stay pure (no
   clock, no input or output); the components draw what they are given and call no model. A real agent comes in as an
   `agent.Source` in place of the demo's player (README, "Plugging a real agent in"); keep keys out of the code.
8. Test the page on an `agent.ManualClock` (see `internal/ui/agent_test.go`), never on real time.
<!-- @bodyshell:end -->

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Languages](README.md#languages).
- A component: [Components](README.md#components).
<!-- @bodyshell:if agents -->
- The Agent page, its events, its keys, a real agent: [Agent page](README.md#agent-page).
<!-- @bodyshell:end -->
- The app's name: [Renaming the app](README.md#renaming-the-app).
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first. A single component comes the same way
  (`npx create-bodyshell add table`; `npx create-bodyshell list --components` names them).
