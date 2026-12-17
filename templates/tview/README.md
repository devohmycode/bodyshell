# Bodyshell, a tview template

A terminal app in Go, ready to use, built from widgets: a header, a navigation pane that folds, a content area that
scrolls, a status bar with the keys that work, light and dark themes with fallbacks for 256 and 16 colours,
`NO_COLOR` and ASCII symbols, settings kept in `settings.toml`, English and French, and the mouse on every control.
It is built on tview and tcell, and follows the terminal shell that every terminal template of create-bodyshell
shares (the same layout, keys, palette and settings).

tview is the widget way of writing a terminal interface in Go: each control is a primitive that keeps its own
state, draws itself and takes its own keys, and the application keeps the focus on one of them. (The `bubbletea`
template is the other way: one model, and a function that turns it into text.)
<!-- @bodyshell:if agents -->

The **Agent** page lets a person talk with an AI agent and follow what it does: streaming answers, reasoning, tool
calls and their approvals, a plan, diffs and code. A demo plays a sample exchange until you plug your own agent in
(see [Agent page](#agent-page)).
<!-- @bodyshell:end -->

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack tview --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` (the default) |
| `agent` | `core`, `agents`: an AI agent app |
| `full` | every module: the Agent page and the component gallery |

| Module | What it brings |
| --- | --- |
| `core` | header, navigation pane, content area and status bar; Home, Appearance and About pages; the keys, their help and the mouse; the palette in light and dark with its colour fallbacks; ASCII symbols; `settings.toml`; English and French; the text, frame, scrolling column, choice, dropdown, button, dialog and notification (always there) |
| `agents` | the Agent page, second in the pane: a conversation and a composer (tview's `TextArea`), with streaming text, reasoning, tool calls and their approvals, a plan, diffs and code blocks (eleven components), the events and the pure function that applies them, and a demo that plays a sample exchange |
| `gallery` | the Components page with the nine base components live, and the seven only it uses: selectable list, table, text field, checkbox, tabs, progress bar, spinner |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

A component comes alone too, with the components it needs, its test and its texts: `npx create-bodyshell add
table` brings the table into a project without the gallery. `npx create-bodyshell list --components` names them
all.

## Getting started

It needs Go 1.26 or newer (golang.org/x/sys 0.50 asks for it) and a terminal of at least 60 × 20 cells. Windows
Terminal, the terminals of macOS and Linux, and those of editors all work.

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
| `COLORFGBG` | The terminal's background, which the "System" theme follows where the terminal sets it |
| `LC_ALL`, `LC_MESSAGES`, `LANG` | Give the language when it is set to "System" |

## What is inside

| Part | Where |
| --- | --- |
| Entry point: reads the settings, starts the app, ends it on a signal | `main.go` |
| The shell: header, pane, content area, status bar, its keys, the help, the notification | `internal/ui/app.go` |
| What the pages share: settings, theme, texts, what the shell does for them; the app's name and version | `internal/ui/context.go` |
| The page interface, one column of widgets per page | `internal/ui/page.go` |
| Home page | `internal/ui/home.go` |
| Appearance page | `internal/ui/appearance.go` |
| About page | `internal/ui/about.go` |
| Palette (light and dark, with the 256- and 16-colour fallbacks) | `internal/theme/light.json`, `internal/theme/dark.json` |
| Colour depth, symbols, tcell styles | `internal/theme/` |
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

Each package has its tests beside it (`*_test.go`). The interface tests run the app as `main.go` does, on tcell's
simulation screen: they send it keys and clicks, wait for it to deal with them, and read what the screen shows, at
80 × 24, 120 × 40 and 60 × 20. `internal/ui/terminal_test.go` runs it on tcell's terminal screen and reads the
escape sequences a terminal would get. The component tests draw one component at a time, without an application.

A terminal app has no icon: the terminal's own stands for it.

## Stack

| Part | Version | Role |
| --- | --- | --- |
| Go | 1.26 or newer (`go.mod`) | Language |
| tview | 0.42.0 (`github.com/rivo/tview`) | The widgets (table, list, text field, checkbox, dropdown, button, flex, pages) and the application: focus, keys, mouse, drawing |
| tcell | 2.13.10 (`github.com/gdamore/tcell/v2`) | The terminal: cells, colours, keys, mouse, alternate screen; the simulation screen of the tests |
| uniseg | 0.4.7 (`github.com/rivo/uniseg`) | The width of a text in cells, as tview and tcell count it |
| BurntSushi/toml | 1.6.0 | Reading `settings.toml` |
| golang.org/x/sys | 0.50.0 | The user's language on Windows |

Every profile needs the same modules, so `go.mod` is the same in all of them.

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

- The depth is read once at launch (`theme.DetectDepth`). Each colour is then given to tcell in the form of that
  depth: a 24-bit colour, a number of the 256-colour palette, or one of the 16 colours. tcell sends it as it is, so
  the terminal gets the palette's own fallbacks and not computed ones.
- tcell sends 24-bit colours when `COLORTERM` says the terminal takes them. When the depth is truecolor for another
  reason (`WT_SESSION`), `main.go` sets tcell's own `TCELL_TRUECOLOR` before the screen opens, unless it is set.
- In truecolor and 256 colours the app paints the `background` and `text` colours; tcell gives the terminal its
  colours back when the app ends.
- In 16 colours the terminal keeps its own background and text, and the selected row is drawn in reverse video.
- With `NO_COLOR` no colour is drawn at all: the focus is bold and underlined, the selected row reversed.
- "System" follows the terminal's background where the terminal names it in `COLORFGBG` (7 and 9 to 15 are light),
  and takes dark otherwise: tcell cannot ask the terminal for its background.
- The styles (`theme.Theme`) are tcell styles made from the palette: `t.Text`, `t.Muted`, `t.Accent`, `t.Focus`,
  `t.Selected`… A component keeps a pointer to the theme of the moment (`&c.Theme`) and reads it each time it draws
  itself, so a change of theme shows at the next draw; a page never writes a colour.
- `Theme.Install` gives tview's own defaults the theme (`tview.Styles`, and `tview.Borders` for ASCII), so that a
  tview primitive made without a style follows it too.

tview's style tags (`[red]`, `[::b]`) are not used: a tag cannot name a colour of the 256-colour palette, and would
turn `[x]` into a style. Texts are written with `components.Print`, which takes a tcell style and no tag; a text
given to a tview primitive that reads tags goes through `tview.Escape` first.

## Appearance settings

All of them are on the **Appearance** page, apply at once and are saved in `settings.toml`: `%APPDATA%\bodyshell` on
Windows, `$XDG_CONFIG_HOME/bodyshell` or `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on
macOS, or the folder `BODYSHELL_CONFIG_DIR` names.

| Setting | Key | Values | Default |
| --- | --- | --- | --- |
| Theme | `theme` | `system` (the terminal's background where `COLORFGBG` names it, else dark), `dark`, `light` | `system` |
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

The keyboard does everything, and so does the mouse. `?` shows these keys in the app.

| Key | Action |
| --- | --- |
| ↑ ↓, or k j | move in a list or a table, or between the controls of a page |
| ← → | change the value of a setting (a choice, the dropdown, the progress bar, the tabs) |
| Enter, Space | open the page, press the button, tick the box, open the dropdown |
| Tab, Shift+Tab | move the focus between the pane and the content, then between the controls of the page |
| 1 … 9 | open the page with this number in the pane |
| PgUp, PgDn | scroll the content |
| Ctrl+B | fold or unfold the navigation pane |
| Ctrl+P | search actions for the current focus, page and app. ↑ ↓ select, Enter runs, Esc closes; an action that cannot run now is marked Unavailable |
| Esc | close the dialog, the help or the dropdown; otherwise go back to the pane |
| ? | the help: every key, in a dialog |
| q, Ctrl+C | quit (q only when no text field has the focus) |

With the mouse: a click opens a page of the pane, presses a button, takes a choice or a tab, ticks the box, opens
the dropdown, chooses an item of a list, takes a row of a table, puts the cursor in the text field; the wheel
scrolls the content. Two quick clicks are two clicks: tview would take them for a double click, which its controls
ignore, so the shell turns it back into a click (`New` in `internal/ui/app.go`).

The pane folds by itself below 70 columns and comes back when the terminal widens; below 60 × 20 the app shows only
"The terminal is too small (60 × 20 at least)". tview gives the terminal back as it found it (main screen, cursor,
line mode, colours, mouse) on quitting, on Ctrl+C and after a panic in the interface, which it lets go on once the
terminal is back; `main.go` ends the app the same way on a signal (SIGINT, SIGTERM).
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
the module. The demo's sample exchange is data of `internal/agent/demo.go`, in English only, as the demo is not part of the interface.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
The gallery's texts are in catalogues of their own, `gallery.en.json` and `gallery.fr.json`, so that they leave with
the module.
<!-- @bodyshell:end -->

A widget keeps its text: a page writes its texts again in `Refresh`, which the shell calls at launch and after each
change of a setting. To add a text: use its key in the code, then add it to `en.json` and `fr.json`. To add a language:
see the head of `internal/i18n/i18n.go`.

## Components

Each base component is a tview primitive: it keeps its own state, takes its own keys and clicks, and draws itself
with the theme. Where tview has the widget, the component is tview's own, embedded in a type that gives it the
theme just before each draw (see `button.go`, the shortest). Where tview has none, the component is written the way
tview writes its own: a type that embeds `*tview.Box` and has `Draw`, `InputHandler` and `MouseHandler` (see
`choice.go`). The shell and the pages use these, which every profile keeps:

| Component | Type | Built on |
| --- | --- | --- |
| Text that wraps; a line in several styles; a rule | `components.Text`, `Line`, `Rule` | own |
| Frame (borders, a title, a scroll mark), for any tview primitive; cards | `components.Frame`, `Card`, `Cards` | own, through tview's `Box.SetDrawFunc` |
| Column that scrolls and keeps the focused control in view | `components.Scroll` | own |
| Setting: a label and its control | `components.Field` | own |
| Choice among a few options (radio buttons) | `components.Choice` | own |
| Dropdown | `components.Select` | tview `DropDown` |
| Button | `components.Button` | tview `Button` |
| Dialog, with a confirmation | `components.Dialog` (`c.Ask`) | own, with tview buttons |
| Notification that goes away by itself | `components.Toast` (`c.Notify`) | own |

The navigation pane is a one-column tview `Table`, the layout tview's `Flex` and `Pages`. The seven other base
components come with the `gallery` module, or one by one (`npx create-bodyshell add table`).
<!-- @bodyshell:if gallery -->
The **Components** page shows the nine of them, and its tests drive each one through the keyboard.

| Component | Type | Built on |
| --- | --- | --- |
| Selectable list | `components.List` | tview `List` |
| Table | `components.Table` | tview `Table` |
| Text field | `components.TextField` | tview `InputField` |
| Checkbox | `components.Checkbox` | tview `Checkbox` |
| Tabs | `components.Tabs` | own |
| Progress bar | `components.Progress` | own |
| Spinner | `components.Spinner` | own |
<!-- @bodyshell:end -->

Two things tview does not do, and what the template does about them:

- **Scrolling a column of widgets.** tview lays primitives out (`Flex`, `Grid`) but does not scroll them.
  `components.Scroll` gives each primitive its place in a column taller than the box and draws through a screen that
  cuts what falls outside, so that a widget may be half in view.
- **Timers.** A progress bar that runs or a spinner that turns needs a draw at regular times: `c.Every` calls a
  function in the app's loop, each call followed by a draw, until it is stopped.
<!-- @bodyshell:if agents -->

## Agent page

The page where a person talks with an AI agent and follows what it does, second in the pane. It follows
`docs/tui-agent.md` of create-bodyshell: the conversation takes the room on top and scrolls, following the latest
line while the reader is at the bottom; the composer is pinned to the bottom under a rule, with the status line (the
model, the context used over its limit, what the agent is doing).

No component calls a model. The page keeps the conversation as plain data (`agent.Conversation`) and changes it with
one pure function, `agent.Apply(conversation, event, now)`, as the events of the answer arrive; the components draw
what they are given. The blocks of a turn are drawn as lines of styled pieces (`agent.Line`, made of `agent.Span`
with tcell styles), which the conversation, a tview primitive, lays out and scrolls; the conversation, the composer
and the approval waiting for an answer take the focus, the keys and the clicks as tview primitives do.

While the demo answers, Ctrl+P offers **Simulate failure**: the demo stops and the turn ends with the error "Test
runner offline". After an error, or after Esc stopped the answer, **Resume run** plays the interrupted exchange again
without another message, and the draft stays as it is. Both are offered only when the source is the demo
(`agent.Player`).

| Component | Function or type | File in `internal/agent/` |
| --- | --- | --- |
| Conversation | `ConversationView` (a primitive), `ConversationLines` | `conversation.go` |
| Message | `MessageView` | `message.go` |
| Streaming text | `StreamingView` | `streaming.go` |
| Reasoning | `ReasoningView` | `reasoning.go` |
| Tool call | `ToolCallView` | `toolcall.go` |
| Approval | `ApprovalView`, and `Approval`, the primitive that takes its focus and its keys | `approval.go` |
| Plan | `PlanView` | `plan.go` |
| Diff | `DiffView` | `diff.go` |
| Code block | `CodeView` | `codeblock.go` |
| Composer | `Composer`, on tview's `TextArea` | `composer.go` |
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

The page gets its events from an `agent.Source`: `Listen(emit)` gives it the function that applies an event to the
page, `Send(text)` starts an answer, `Answer(id, answer)` gives the person's answer to an approval (the page's
callback), `Stop()` stops the answer, and `Model()` names the model on the status line. The demo's `agent.Player` is
one. To use your own model or agent:

1. Write a type with those methods. tview runs one loop: `emit` is called in it. Read your stream in a goroutine and
   bring each event into the loop with `c.Queue(func() { emit(event) })` (tview's `QueueUpdateDraw`).
2. Give it to the page in `newAgentPage` (`internal/ui/agent.go`): `p.use(agent.RealClock{Queue: c.Queue},
   yourSource)`.
3. Keep keys and secrets out of the code: read them from the environment or from a file of the user's.

The template holds no network code and no key.

### The demo

`internal/agent/demo.go` holds a sample exchange as a script: events with the time to wait before each, in English
only. Sending a message plays it; answering the approval lets it go on, Deny cancels the call and closes the turn,
Esc stops it. A second message plays a shorter exchange that calls the same tool, which shows what Always allow
does. The player runs on an `agent.Clock`: `agent.RealClock` in the app, which calls back in tview's loop through
`c.Queue`, and `agent.ManualClock` in the tests, which move it a step at a time (`Step`) inside the app's loop.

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
| | Home, End | go to the top; go to the latest line and follow it again |
| | Tab | move the focus to the composer, or to an approval waiting for an answer |
| Approval | ← → (or h l) then Enter | choose and answer |
| | y, a, n | allow once, always allow, deny |
| | Esc | stop the answer: the tool call is cancelled |

Shift+Tab goes round the same parts the other way. With the mouse, a click on the line of a reasoning or a tool call
folds or unfolds it, a click on a choice of an approval answers, and a click on the composer gives it the focus.

While a message is being written, letters, digits and `?` go into the composer; `q`, the page numbers and the help
work from the conversation or the pane. While the agent answers, the composer takes no text, and while it waits for
an approval the composer says so. The approval takes the focus when it comes and gives it back to the composer once
answered.

### Layout and tests

The Agent page fills the content area with a layout of its own (`agentLayout`, the `filler` interface of
`internal/ui/page.go`) rather than a column: the content area shows it with no blank row above, and the page takes
Tab, PgUp, PgDn and Esc before the shell (`Key`). When an approval comes or a turn ends, it moves the focus through
`c.Focus`. The tests replay the two drawings of `docs/tui-agent.md`, at 80 × 24 and 120 × 40, line for line
(`internal/ui/agent_drawings_test.go`), and drive the demo on a manual clock inside the app's loop: a path by
keyboard, Esc, Deny, Always allow, following and letting go, the mouse, French, ASCII and `NO_COLOR`. The component
tests (`internal/agent/components_test.go`) draw each component on tcell's simulation screen, with Unicode and ASCII
symbols.
<!-- @bodyshell:end -->

## Adding a page

1. Create `internal/ui/my_page.go` with a type that embeds `basePage` and a function `newMyPage(c *Context)` that
   makes its widgets with the theme (`&c.Theme`) and adds them to a column, `components.NewScroll`, kept in `body`.
   Write `Title` (the key of its name) and `Refresh` (its texts and values). See `home.go` for a page without
   controls and `appearance.go` for one with controls: it also writes `Controls` (the primitives Tab goes through,
   in order), `Hints` (the keys of the focused control, for the status bar) and `Leave` when it opens something.
2. Add it to `Pages()` in `internal/ui/app.go`, where the pane's order is set; the number keys follow that order.
3. Add the page's texts to `internal/i18n/locales/en.json` and `fr.json`, its title under `page.…`.
4. Add a test beside it: `start(t, 80, 24).openPage("page.my")`, press keys, read the screen (see `app_test.go`).

The shell scrolls the page and keeps the focused control in view, with the group it belongs to (`Scroll.Group`). To
change a saved setting, add a field to `settings.Settings` and change it with
`c.Change(func(s *settings.Settings) { … })`; the shell then calls `Refresh` on every page.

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
- The mouse does more than the shared shell asks: it works on every control, as tview's primitives take clicks.
- "System" theme: tcell cannot ask the terminal for its background, so the app reads `COLORFGBG`, else takes dark.
- The list of the language dropdown opens over the lines under it, as tview's `DropDown` does, rather than pushing
  them down; tview would also search the list on a letter, which is left out: letters stay the shell's.
- ↑ ↓ on a control that has no use for them (a choice, a button, the text field) move to the control before or
  after it, on every page.
- Below 60 × 20 the keys do nothing but quit, since nothing shows what they would do.
- The text field has tview's look, a field in the surface colour (underlined where the terminal keeps its own
  colours), with no brackets around it.
- When the terminal gets too narrow for the pane while the pane has the focus, the focus moves to the content one
  draw later: tview cannot move the focus while it draws.
<!-- @bodyshell:if agents -->
- On the Agent page, which follows `docs/tui-agent.md`, the status bar shows the keys of the focused part, then
  `? help` (`Ctrl+C quit` while a message is written), as its drawings do: `q quit` is not listed there, though `q`
  quits from the conversation and the approval.
- Tab also reaches an approval waiting for an answer, so that what it would change can be read in the conversation
  before answering; Esc in the conversation goes back to the pane.
- An approval that comes behind the help or a dialog takes the focus once they close; one that comes while another
  page is on screen takes it when the Agent page is entered.
- A message longer than five lines scrolls inside the composer's five lines.
- Answers are plain text: only lines between two lines of three backticks are drawn as a code block.
- `ToolStart` may carry the call's full arguments (`Args`), shown when the call is unfolded; a `ToolEnd` without a
  duration is measured by the page.
<!-- @bodyshell:end -->

## Third-party licences

The template is under the MIT licence (`LICENSE`). tview, uniseg, go-colorful and BurntSushi/toml (MIT), tcell and
gdamore/encoding (Apache-2.0, whose text is in `LICENSE-APACHE-2.0.txt`), golang.org/x/sys, x/term and x/text
(BSD-3-Clause) keep their own licences; `THIRD_PARTY_NOTICES.md` lists them all, to ship with what you distribute.
