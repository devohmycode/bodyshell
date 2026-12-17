# Bodyshell, a Bubble Tea template

A terminal app in Go, ready to use: a header, a navigation pane that folds, a content area that scrolls, a status bar
with the keys that work, light and dark themes with fallbacks for 256 and 16 colours, `NO_COLOR` and ASCII symbols,
settings kept in `settings.toml`, English and French. It is built on Bubble Tea, Bubbles and Lip Gloss, and follows
the terminal shell that every terminal template of create-bodyshell shares (the same layout, keys, palette and
settings in Ink, Textual, Ratatui and Bubble Tea).
<!-- @bodyshell:if agents -->

The **Agent** page lets a person talk with an AI agent and follow what it does: streaming answers, reasoning, tool
calls and their approvals, a plan, diffs and code. A demo plays a sample exchange until you plug your own agent in
(see [Agent page](#agent-page)).
<!-- @bodyshell:end -->

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack bubbletea --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` (the default) |
| `agent` | `core`, `agents`: an AI agent app |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | header, navigation pane, content area and status bar; Home, Appearance and About pages; the keys and their help; the palette in light and dark with its colour fallbacks; ASCII symbols; `settings.toml`; English and French; the dialog and the notification (always there) |
| `agents` | the Agent page, second in the pane: a conversation and a composer, with streaming text, reasoning, tool calls and their approvals, a plan, diffs and code blocks (eleven components), the events and the pure function that applies them, and a demo that plays a sample exchange; Bubbles (`charm.land/bubbles/v2`) comes with it, for the composer |
| `gallery` | the Components page with the nine base components live, and the seven only it uses: selectable list, table, text field, checkbox, tabs, progress bar, spinner; Bubbles (`charm.land/bubbles/v2`) comes with it |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

A component comes alone too, with the components it needs, its test, its texts and the modules `go.mod` requires for
it: `npx create-bodyshell add table` brings the table into a project without the gallery. `npx create-bodyshell list
--components` names them all.

## Getting started

It needs Go 1.26 or newer (Bubble Tea 2.2 requires it) and a terminal of at least 60 × 20 cells. Windows Terminal,
the terminals of macOS and Linux, and those of editors all work.

```bash
go run .                  # runs the app in this terminal
go build                  # makes ./bodyshell (bodyshell.exe on Windows), which runs on its own
go test ./...             # tests of the shell, the pages, the components, the settings and the translations
go vet ./...              # Go's own checks
npx create-bodyshell verify   # go build ./... then go test ./..., and the contrast of the palette
```

`go run . --version` prints the name and version; `--help` the variables below.

Environment variables:

| Variable | Effect |
| --- | --- |
| `BODYSHELL_CONFIG_DIR` | Keeps `settings.toml` in this folder (to try things without touching yours; the tests use it) |
| `BODYSHELL_ASCII=1` | Draws with ASCII symbols, whatever the setting says |
| `NO_COLOR` | Any value turns every colour off; emphasis then uses bold, underline and reverse video |
| `COLORTERM`, `WT_SESSION`, `TERM` | Give the colour depth: truecolor when `COLORTERM` is `truecolor` or `24bit`, or when `WT_SESSION` is set (Windows Terminal, which sets neither `COLORTERM` nor `TERM`); else 256 colours when `TERM` holds `256`; else the 16 colours of the terminal |
| `LC_ALL`, `LC_MESSAGES`, `LANG` | Give the language when it is set to "System" |

## What is inside

| Part | Where |
| --- | --- |
| Entry point: reads the settings, starts the program | `main.go` |
| The shell (root model): header, pane, content area, status bar, help, scrolling, mouse | `internal/ui/app.go` |
| What the pages share: settings, theme, texts, notification; the app's name and version | `internal/ui/context.go` |
| The page interface, one model per page | `internal/ui/page.go` |
| Home page | `internal/ui/home.go` |
| Appearance page | `internal/ui/appearance.go` |
| About page | `internal/ui/about.go` |
| Palette (light and dark, with the 256- and 16-colour fallbacks) | `internal/theme/light.json`, `internal/theme/dark.json` |
| Colour depth, symbols, Lip Gloss styles | `internal/theme/` |
| Settings and their file | `internal/settings/settings.go` |
| English and French | `internal/i18n/locales/en.json`, `internal/i18n/locales/fr.json` |
| Base components | `internal/components/` |
| Design tokens and their contrast | `docs/tokens.md`, `tokens.json` |
<!-- @bodyshell:if agents -->

The Agent page is in `internal/ui/agent.go`; the conversation it keeps, its events, its eleven components and the
demo are in `internal/agent/` (see [Agent page](#agent-page)).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->

The Components page is in `internal/ui/gallery.go`, the seven components only it uses in `internal/components/`
(`list.go`, `table.go`, `textfield.go`, `checkbox.go`, `tabs.go`, `progress.go`, `spinner.go`).
<!-- @bodyshell:end -->

Each package has its tests beside it (`*_test.go`). The interface tests drive the root model with messages (window
size, keys, mouse) and read what `View()` draws, at 80 × 24, 120 × 40 and 60 × 20.

A terminal app has no icon: the terminal's own stands for it.

## Stack

| Part | Version | Role |
| --- | --- | --- |
| Go | 1.26 or newer (`go.mod`) | Language |
| Bubble Tea | 2.2.0 (`charm.land/bubbletea/v2`) | The program: models, messages, rendering, keyboard, mouse, alternate screen |
| Lip Gloss | 2.1.1 (`charm.land/lipgloss/v2`) | Styles and colours |
| colorprofile, x/ansi | 0.4.3, 0.12.0 | The colour profile given to Bubble Tea; text width, cutting and wrapping |
| BurntSushi/toml | 1.6.0 | Reading `settings.toml` |
| golang.org/x/sys | 0.47.0 | The user's language on Windows |
<!-- @bodyshell:if agents -->

The Agent page adds Bubbles 2.2.2 (`charm.land/bubbles/v2`): its composer is Bubbles' `textarea`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->

The gallery adds Bubbles 2.2.2 (`charm.land/bubbles/v2`): the list, table, text field, progress bar and spinner it
shows are built on it.
<!-- @bodyshell:end -->

## Theme

The palette has nine colours, named as in every terminal template: `background`, `surface`, `text`, `text-muted`,
`accent`, `success`, `warning`, `danger`, `border`. Each has a light and a dark value, a number in the 256-colour
palette and one among the 16 colours of the terminal; they live in `internal/theme/light.json` and `dark.json`, which
the app embeds. `docs/tokens.md` lists them with their roles and the contrast of each text on what it stands on (all
above 4.5:1); `npx create-bodyshell verify` checks those pairs again after a change.

| Name | Role | Light | Dark | 16 colours |
| --- | --- | --- | --- | --- |
| `background` | the app's background | `#f4f5f7` (255) | `#1c1f25` (234) | the terminal's own |
| `surface` | cards, dialogs, the selected row of an inactive list | `#ffffff` (231) | `#252930` (235) | the terminal's own |
| `text` | text | `#1f2329` (235) | `#d5d7db` (188) | the terminal's own |
| `text-muted` | hints, the status bar, inactive tabs | `#5b636e` (241) | `#9aa1ab` (247) | bright black |
| `accent` | the current page, focus, selection, links | `#2f6a85` (24) | `#79b4cf` (110) | cyan |
| `success` | done, valid | `#1d7350` (23) | `#5fc49a` (78) | green |
| `warning` | needs a look | `#8a5a00` (94) | `#e2b552` (179) | yellow |
| `danger` | errors, deleting | `#b02e26` (124) | `#ee8077` (210) | red |
| `border` | borders and rules | `#c9cdd4` (252) | `#3b4049` (238) | bright black |

How colours reach the screen:

- The depth is read once at launch (`theme.DetectDepth`) and given to Bubble Tea (`tea.WithColorProfile`), so that
  it draws the palette's own fallbacks and not computed ones.
- In truecolor and 256 colours the whole terminal takes the `background` and `text` colours while the app runs
  (Bubble Tea's `View.BackgroundColor`), and gets its own back when the app ends. The app waits for the terminal to
  tell its background first (300 ms at most), so that "System" can follow it.
- In 16 colours the terminal keeps its own background and text, and the selected row is drawn in reverse video.
- With `NO_COLOR` no colour is drawn at all: the focus is bold and underlined, the selected row reversed.
- The styles (`theme.Theme`) come from the palette: `t.Text`, `t.Muted`, `t.Accent`, `t.Focus`, `t.Selected`… A page
  never writes a colour.

## Appearance settings

All of them are on the **Appearance** page, apply at once and are saved in `settings.toml`: `%APPDATA%\bodyshell` on
Windows, `$XDG_CONFIG_HOME/bodyshell` or `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on
macOS, or the folder `BODYSHELL_CONFIG_DIR` names.

| Setting | Key | Values | Default |
| --- | --- | --- | --- |
| Theme | `theme` | `system` (the terminal's background, dark when it does not say), `dark`, `light` | `system` |
| Language | `language` | `system`, `en`, `fr` | `system` |
| Symbols | `symbols` | `unicode`, `ascii` (boxes with `+ - \|`, checks `[x]`, radio buttons `(*)`, pointer `>`, ellipsis `...`) | `unicode` |
| Navigation pane unfolded | `pane` | `true`, `false` (Ctrl+B) | `true` |

```toml
theme = "system"      # system, dark, light
language = "system"   # system, en, fr
symbols = "unicode"   # unicode, ascii
pane = true           # whether the navigation pane is unfolded
```

Good to know:

- A missing or unreadable file gives the defaults; a value the app does not know is replaced by its default.
- The file is written beside itself first and then moved over, so that a crash never leaves half a file. When it
  cannot be written, the change still holds for the run and a notification says so.
- "Restore the defaults" puts the theme and the symbols back to their defaults; it keeps the language and the pane.
- The colour depth is shown, not set: it comes from the terminal.
- ASCII stays on whatever the setting says when `BODYSHELL_ASCII` is set or, outside Windows, when `LC_ALL`,
  `LC_CTYPE` or `LANG` does not name UTF-8.

## Keys

The keyboard does everything; the mouse is a bonus. `?` shows these keys in the app.

| Key | Action |
| --- | --- |
| ↑ ↓, or k j | move in a list or between settings |
| ← → | change the value of a setting (a choice, the progress bar, the tabs) |
| Enter, Space | open the page, press the button, tick the box |
| Tab, Shift+Tab | move the focus between the pane and the content, then between the controls of the page |
| 1 … 9 | open the page with this number in the pane |
| PgUp, PgDn | scroll the content |
| Ctrl+B | fold or unfold the navigation pane |
| Ctrl+P | search actions for the current focus, page and app. ↑ ↓ select, Enter runs, Esc closes; an action that cannot run now is marked Unavailable |
| Esc | close the dialog or the help; otherwise go back to the pane |
| ? | the help: every key, in a dialog |
| q, Ctrl+C | quit (q only when no text field has the focus) |

A click on a page of the pane opens it; the wheel scrolls the content. The pane folds by itself below 70 columns and
comes back when the terminal widens; below 60 × 20 the app shows only "The terminal is too small (60 × 20 at
least)". Bubble Tea gives the terminal back as it found it (main screen, cursor, line mode, colours) on quitting, on
Ctrl+C and after a panic.
<!-- @bodyshell:if agents -->

The Agent page adds the keys of its composer, its conversation and its approvals: see [Agent page](#agent-page).
<!-- @bodyshell:end -->

## Languages

The interface is in English and in French. English is the default: "System" reads `LC_ALL`, `LC_MESSAGES`, then
`LANG` (and the user's display language on Windows) and falls back on English when it is not French. The language
is chosen on **Appearance > Language** and changes every text at once.

Every text is looked up by its key, always written as a literal: `c.T("home.title")`, or `c.Tf("about.version",
v)` for a text with values (fmt verbs). A key kept in a table is marked `i18n.Key("option.dark")` and translated
where it is shown. `internal/i18n/locales/en.json` holds the English texts and `fr.json` the French ones, each under
its whole key (`"page.home": "Home"`); the catalogues are built into the app, and it reads every one of the folder
by the language its name ends with. The tests of `internal/i18n` fail when a key of the code is missing from a
catalogue, when the two languages differ, when a text is no longer used, or when a translation drops a value.
<!-- @bodyshell:if agents -->
The Agent page's texts are in catalogues of their own, `agents.en.json` and `agents.fr.json`, so that they leave with
the module. The demo's
sample exchange is data of `internal/agent/demo.go`, in English only, as the demo is not part of the interface.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
The gallery's texts are in catalogues of their own, `gallery.en.json` and `gallery.fr.json`, so that they leave with
the module.
<!-- @bodyshell:end -->

To add a text: use its key in the code, then add it to `en.json` and `fr.json`. To add a language: see the head of
`internal/i18n/i18n.go`.

## Components

Each base component keeps its own state, takes the keys its page gives it and draws itself with the theme. The shell
uses three of them, which every profile keeps:

| Component | Type | Built on |
| --- | --- | --- |
| Frame (borders, a title, a scroll mark) | `components.Frame` | own |
| Dialog, with a confirmation | `components.Dialog` | own |
| Notification that goes away by itself | `components.Toast` (`c.Notify`) | own |

The seven other base components come with the `gallery` module, or one by one (`npx create-bodyshell add table`).
<!-- @bodyshell:if gallery -->
The **Components** page shows the nine of them, and its tests drive each one through the keyboard.

| Component | Type | Built on |
| --- | --- | --- |
| Selectable list | `components.List` | Bubbles `list` |
| Table | `components.Table` | Bubbles `table` |
| Text field | `components.TextField` | Bubbles `textinput` |
| Checkbox | `components.Checkbox` | own |
| Tabs | `components.Tabs` | own |
| Progress bar | `components.Progress` | Bubbles `progress` |
| Spinner | `components.Spinner` | Bubbles `spinner` |
<!-- @bodyshell:end -->

The Appearance page draws its radio buttons, its dropdown and its button with small functions of
`internal/ui/appearance.go`.
<!-- @bodyshell:if agents -->

## Agent page

The page where a person talks with an AI agent and follows what it does, second in the pane. It follows
`docs/tui-agent.md` of create-bodyshell: the conversation takes the room on top and scrolls, following the latest
line while the reader is at the bottom; the composer is pinned to the bottom under a rule, with the status line (the
model, the context used over its limit, what the agent is doing).

No component calls a model. The page keeps the conversation as plain data (`agent.Conversation`) and changes it with
one pure function, `agent.Apply(conversation, event, now)`, as the events of the answer arrive; the components draw
what they are given.

While the demo answers, Ctrl+P offers **Simulate failure**: the demo stops and the turn ends with the error "Test
runner offline". After an error, or after Esc stopped the answer, **Resume run** plays the interrupted exchange again
without another message, and the draft stays as it is. Both are offered only when the source is the demo
(`agent.Player`).

| Component | Function or type | File in `internal/agent/` |
| --- | --- | --- |
| Conversation | `ConversationView` | `conversation.go` |
| Message | `MessageView` | `message.go` |
| Streaming text | `StreamingView` | `streaming.go` |
| Reasoning | `ReasoningView` | `reasoning.go` |
| Tool call | `ToolCallView` | `toolcall.go` |
| Approval | `ApprovalView` | `approval.go` |
| Plan | `PlanView` | `plan.go` |
| Diff | `DiffView` | `diff.go` |
| Code block | `CodeView` | `codeblock.go` |
| Composer | `Composer`, on Bubbles' `textarea` | `composer.go` |
| Status line | `StatusLine` | `statusline.go` |

### Events

| Event | What changes |
| --- | --- |
| `Message{Who, Text}` | a turn starts |
| `Reasoning{Text}`, `ReasoningEnd{}` | the reasoning grows; then it folds, with how long it took |
| `Text{Piece}` | the answer grows; lines between two lines of three backticks are drawn as a code block |
| `Plan{Tasks}` | the plan is replaced |
| `ToolStart{ID, Name, Summary, Args}` | a tool call appears, running (`Args`, optional, shows when it is unfolded) |
| `Ask{ID, Tool, Touches, Risk}` | the agent waits for an answer: an approval card takes the focus |
| `ToolEnd{ID, Mark, Result, Took}` | the call takes its final state; its result is text, a diff or code |
| `Usage{Used, Limit}` | the context meter moves |
| `Done{}`, `Stopped{}`, `Error{Message}` | the turn ends and the composer takes text again |

`agent.Respond(conversation, id, answer, now)` applies the person's answer to an approval: Allow once, Always allow
(the next calls of the same tool run without asking until the app closes; it is not saved), or Deny (the call is
cancelled). Both functions leave the conversation they are given as it was; `internal/agent/events_test.go` feeds
them events without a clock or a terminal.

### Plugging a real agent in

The page gets its events from an `agent.Source`: `Send(text)` starts an answer, `Answer(id, answer)` gives the
person's answer to an approval (the page's callback), `Stop()` stops the answer, `Update(msg)` turns the source's own
messages into events, and `Model()` names the model on the status line. The demo's `agent.Player` is one. To use your
own model or agent:

1. Write a type with those methods. It may run its requests in commands (`tea.Cmd`) that return its own messages,
   or read a stream in a goroutine and send `agent.EventMsg{Event: …}` to the program with `Program.Send`.
2. Give it to the page in `newAgentPage` (`internal/ui/agent.go`): `newAgentPageOn(agent.RealClock{}, yourSource)`.
3. Keep keys and secrets out of the code: read them from the environment or from a file of the user's.

The template holds no network code and no key.

### The demo

`internal/agent/demo.go` holds a sample exchange as a script: events with the time to wait before each, in English
only. Sending a message plays it; answering the approval lets it go on, Deny cancels the call and closes the turn,
Esc stops it. A second message plays a shorter exchange that calls the same tool, which shows what Always allow
does. The player runs on an `agent.Clock`: `agent.RealClock` in the app, `agent.ManualClock` in the tests, which
deliver its messages themselves.

### Keys

| Where | Key | Action |
| --- | --- | --- |
| Composer | Enter | send the message |
| | Ctrl+J, or Alt+Enter and Shift+Enter where the terminal reports them | add a line |
| | ↑ in an empty composer | bring back the last message sent |
| | Esc | stop the answer in progress; with none, go back to the pane |
| | Tab | move the focus to the conversation |
| Conversation | ↑ ↓, or k j | move between the blocks that fold (reasoning, tool calls) |
| | Enter, Space | fold or unfold the block |
| | PgUp, PgDn (from the composer too), the mouse wheel | scroll |
| | End | go to the latest line and follow it again |
| | Tab | move the focus to the composer, or to an approval waiting for an answer |
| Approval | ← → then Enter | choose and answer |
| | y, a, n | allow once, always allow, deny |
| | Esc | stop the answer: the tool call is cancelled |

While a message is being written, letters, digits and `?` go into the composer; `q`, the page numbers and the help
work from the conversation or the pane. While the agent answers, the composer takes no text, and while it waits for
an approval the composer says so. The approval takes the focus when it comes and gives it back to the composer once
answered.

### Layout and tests

The Agent page lays out the whole content area itself (`Fill`, the `filler` interface of `internal/ui/page.go`): the
shell gives it every row and does not scroll it; PgUp, PgDn and the wheel go to the conversation. The tests replay
the two drawings of `docs/tui-agent.md`, at 80 × 24 and 120 × 40, line for line (`internal/ui/agent_drawings_test.go`),
and drive the demo on a manual clock: a path by keyboard, Esc, Deny, Always allow, following and letting go, French,
ASCII and `NO_COLOR`.
<!-- @bodyshell:end -->

## Adding a page

1. Create `internal/ui/my_page.go` with a type that implements `Page` (`internal/ui/page.go`). A page without
   controls embeds `basePage` and writes only `Title` and `View`; a page with controls keeps the index of the
   focused one and writes `Enter`, `Move`, `Leave`, `Key` and `Hints` (see `appearance.go`).
2. Add it to `Pages()` in `internal/ui/app.go`, where the pane's order is set; the number keys follow that order.
3. Add the page's texts to `internal/i18n/locales/en.json` and `fr.json`, its title under `page.…`.
4. Add a test beside it: open the page with its number key, press keys, read `View()` (see `app_test.go`).

`View` returns the page's lines and those of the focused control; the shell scrolls the page and keeps the focused
control in view. To change a saved setting, add a field to `settings.Settings` and change it with
`c.Change(func(s *settings.Settings) { … })`.

## Renaming the app

create-bodyshell already gave the project its name. To change it later:

| What | Where |
| --- | --- |
| Module path, and so the executable's name | `go.mod`: `module bodyshell` (and the imports `bodyshell/internal/…`); use your repository's path, such as `github.com/you/app`, before you publish it |
| Name shown, letter of the header, version | `internal/ui/context.go`: `AppName`, `AppMark`, `Version` |
| Settings folder | `internal/ui/context.go`: `AppSlug` |
| Environment variables | `internal/settings/settings.go`: `EnvConfigDir`; `internal/theme/env.go`: `EnvASCII` |
| Help of the command line | `main.go`: `usage` |
| Builds to ignore | `.gitignore` |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell` (whatever the case) in the project finds all these places.

## Differences from the shared shell

The template follows `docs/tui-shell.md` of create-bodyshell. Where it goes further or differs:

- The arrows of the status bar and the help are written `Up/Down` and `Left/Right` in ASCII, and the header's
  separators `>` and `-`, since `↑↓`, `›` and `·` are not ASCII either.
- On the Home page the cards keep the drawing's two, also with the gallery, so that the page fits in 80 × 24 without
  scrolling.
- PgUp and PgDn scroll the content; a mark on the right border of the content shows where a long page stands.
- The mouse opens a page of the pane and scrolls the content; a click on a control of a page does nothing.
<!-- @bodyshell:if agents -->
- On the Agent page, which follows `docs/tui-agent.md`, the status bar shows the keys of the focused part, then
  `? help` (`Ctrl+C quit` while a message is written), as its drawings do: `q quit` is not listed there, though `q`
  quits from the conversation and the approval.
- Tab also reaches an approval waiting for an answer, so that what it would change can be read in the conversation
  before answering; Esc in the conversation goes back to the pane.
- A message longer than five lines scrolls inside the composer's five lines.
- Answers are plain text: only lines between two lines of three backticks are drawn as a code block.
- `ToolStart` may carry the call's full arguments (`Args`), shown when the call is unfolded; a `ToolEnd` without a
  duration is measured by the page.
<!-- @bodyshell:end -->

## Third-party licences

The template is under the MIT licence (`LICENSE`). Bubble Tea, Bubbles, Lip Gloss and the other Charm libraries
(MIT), BurntSushi/toml (MIT), golang.org/x/sys and x/sync (BSD-3-Clause), and the other modules built into the app
keep their own licences; `THIRD_PARTY_NOTICES.md` lists them all, to ship with what you distribute.
