# Bodyshell

Notes for coding agents working on this app. It was started from the `tview` template of create-bodyshell: a
terminal app in Go built from the widgets of tview, on tcell. [README.md](README.md) says everything at length; this
file is the short version.

## Commands

```bash
go run .                       # runs the app in this terminal
go build ./... && go test ./...   # builds every package, then runs the tests
go vet ./... && gofmt -l .     # Go's own checks and the formatting; keep both clean
npx create-bodyshell verify    # after every change: go build ./..., go test ./..., colour contrast
```

`verify` runs the checks that `bodyshell.json` lists, then checks that every text of the palette stays readable on
what it stands on. A change is done when it passes; `--json` gives its result to a program.

## Where things are

- The shell: header, navigation pane, content area, status bar, its keys, the help, the notification:
  `internal/ui/app.go`. The pages' list and order: `Pages()` in the same file.
- One type per page, implementing `Page` (`internal/ui/page.go`): `internal/ui/home.go`, `appearance.go`,
  `about.go`. A page is a column of widgets (`components.Scroll`).
<!-- @bodyshell:if agents -->
- The Agent page: `internal/ui/agent.go`, which lays out the content area itself (the `filler` interface of
  `page.go`). Its parts in `internal/agent/`: the conversation as plain data (`agent.go`), the events and the pure
  `Apply` (`events.go`), one file per component, the styled lines they draw (`look.go`), the demo's script and
  player (`demo.go`) and its clock (`clock.go`).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The Components page, which shows the nine base components: `internal/ui/gallery.go`.
<!-- @bodyshell:end -->
- What the pages share (settings, theme, texts, notification, dialog, timer) and the app's name and version:
  `internal/ui/context.go`.
- Colours: `internal/theme/light.json` and `dark.json` (each colour in truecolor, 256 and 16 colours); tcell styles
  built from them in `internal/theme/theme.go`; `docs/tokens.md` lists the pairs that must stay readable.
- Colour depth and symbols (Unicode or ASCII): `internal/theme/depth.go`, `symbols.go`; the variable that asks for
  ASCII: `env.go`.
- Settings and `settings.toml`: `internal/settings/settings.go`.
- Every text, in English and French: `internal/i18n/locales/en.json` and `fr.json`, and beside them the catalogues
  of a module or a component (`agents.en.json`, `agents.fr.json`), each text under its whole key.
- Base components: `internal/components/`. tview's own widgets dressed in the theme (`button.go`, `select.go`) and
  the ones tview lacks (`text.go`, `frame.go`, `scroll.go`, `choice.go`, `dialog.go`, `toast.go`).
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows goes through `c.T("key")` or `c.Tf("key", values…)`, with a literal key, and has
   its line in both `en.json` and `fr.json` (`internal/i18n/locales`); a key kept in a table goes through
   `i18n.Key("key")`. `go test ./...` fails when one is missing or unused. A widget keeps its text: set it in the
   page's `Refresh`, which runs at launch and after each change of a setting.
2. Colours come from the theme's styles (`t.Text`, `t.Muted`, `t.Accent`, `t.Focus`, `t.Selected`…), never a
   written colour nor a tview colour tag (`[red]`), so that the fallbacks and `NO_COLOR` keep working. Boxes and
   marks come from `t.Sym`, so that ASCII keeps working. A component keeps `&c.Theme` and reads it when it draws.
3. Write texts on screen with `components.Print`, which reads no tag. A text given to a tview primitive that reads
   tags (a button's label, a table cell) goes through `tview.Escape`, or `[x]` disappears.
4. A new tview widget gets a small type that embeds it and gives it the theme in `Draw` (see
   `internal/components/button.go`); a widget tview lacks embeds `*tview.Box` (see `choice.go`).
5. The app must fit in 80 × 24 and work down to 60 × 20: test new pages at those sizes (`checkShell` in
   `internal/ui/helpers_test.go`).
6. Keep the template's shape: one column of widgets per page, the shell's keys in `Shell.key`, settings changed
   through `c.Change`. Do not read the environment elsewhere than `NewContext`.
7. tview runs one loop. Change a widget from a key or mouse handler, or through `c.Every`; from another goroutine,
   go through `App.QueueUpdateDraw`. Never move the focus while drawing (`Draw`, the before-draw hook).
8. Tests wait for the app, never for a set time: `press`, `click`, `do`, `get` and `waitFor` in
   `internal/ui/helpers_test.go`; `expire` and `tick` stand for the clock.
9. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
10. Run `npx create-bodyshell verify` before saying a change is done.
<!-- @bodyshell:if agents -->
11. On the Agent page, change the conversation only through `agent.Apply` and `agent.Respond`, which stay pure (no
    clock, no input or output); the components draw what they are given and call no model. A real agent comes in as
    an `agent.Source` in place of the demo's player, its events brought into tview's loop with `c.Queue` (README,
    "Plugging a real agent in"); keep keys out of the code.
12. Test the page on an `agent.ManualClock`, never on real time: the tests give the page one (`p.use`) and move it a
    step at a time inside the app's loop (`playUntil` in `internal/ui/agent_test.go`).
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
