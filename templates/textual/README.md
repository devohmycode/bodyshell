# Bodyshell, a Textual template

A terminal app template in Python on [Textual](https://textual.textualize.io), styled with TCSS: the shell that all
the Bodyshell terminal templates share (header, foldable navigation pane, content area, status bar with the keys),
light and dark themes on a nine-colour palette with its 256- and 16-colour fallbacks, `NO_COLOR` and ASCII symbols,
settings kept in `settings.toml`, English and French.
<!-- @bodyshell:if agents -->

It also holds an **Agent page**, where a person talks with an AI agent and follows what it does: streaming answers,
reasoning, a plan, tool calls and their approvals, diffs and code. A demo agent plays a sample exchange, so the page is
alive at once; an app plugs its own agent in its place (see [Agent page](#agent-page)).
<!-- @bodyshell:end -->

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack textual --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | header, foldable navigation pane, status bar, Home, Appearance and About pages, help dialog, the base components, themes and colour fallbacks, settings, English and French (always there) |
| `gallery` | the Components page, which shows the nine base components live, and its tests |
<!-- @bodyshell:if agents -->

The `agent` profile keeps `core` and `agents`: the shell and the Agent page, without the gallery. The `agents` module
brings the Agent page, its eleven components, the events that drive them, a demo agent played on a clock, and their
tests.
<!-- @bodyshell:end -->

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

It needs [uv](https://docs.astral.sh/uv/) 0.13 or newer, which fetches Python 3.12 or newer when the machine has none
(`winget install astral-sh.uv`, `brew install uv`, or `curl -LsSf https://astral.sh/uv/install.sh | sh`).

```bash
uv sync                  # creates .venv and installs the versions of uv.lock
uv run bodyshell         # runs the app in this terminal (python -m bodyshell does the same)
uv run pytest            # the tests: shell at 80 x 24 and 120 x 40, keys, settings, themes, translations, components
```

The app runs in the terminals of Windows (Windows Terminal, the console of Windows 10 and later), Linux and macOS. It
was built and tested on Windows 11 with Python 3.12 and 3.14, and is tested in CI on Linux and macOS, through Textual's
test harness (`App.run_test` and its Pilot). On Linux and macOS, `tests/test_restore.py` also runs the app in a
pseudo-terminal and checks that leaving gives the terminal back. Its look in a real terminal is still to be checked by
eye.

Environment variables that help while developing:

| Variable | Effect |
|---|---|
| `BODYSHELL_CONFIG_DIR` | Keeps `settings.toml` in this folder (the tests use it, to leave yours alone) |
| `BODYSHELL_ASCII=1` | Draws with ASCII symbols, whatever the setting says |
| `NO_COLOR` (any value) | No colour at all: emphasis in bold, underline and reverse video |
| `COLORTERM`, `WT_SESSION`, `TERM` | The colour depth: truecolor when `COLORTERM` is `truecolor` or `24bit`, or when `WT_SESSION` is set (Windows Terminal); else 256 colours when `TERM` holds `256`; else 16 |
| `TEXTUAL_COLOR_SYSTEM` | `truecolor`, `256` or `standard` (16) forces a depth, to see the fallbacks in any terminal |
| `LANG`, `LC_ALL`, `LC_MESSAGES` | The language that "System" follows |

## What the template holds

| Part | Where |
|---|---|
| Name, mark, settings folder and environment variables of the app | `src/bodyshell/__init__.py` |
| The command (`uv run bodyshell`) | `src/bodyshell/__main__.py`, `[project.scripts]` in `pyproject.toml` |
| The shell: layout, keys, pane, resizing, "too small" notice, status bar hints | `src/bodyshell/app.py` |
| Header, navigation list, status bar, help dialog | `src/bodyshell/shell.py` |
| The shell's look (TCSS) | `src/bodyshell/app.tcss` |
| Pages and their order | `src/bodyshell/pages/` (`PAGES` in `__init__.py`; Home, Appearance, About) |
| Base components (one module each) and their look | `src/bodyshell/components/`, `components/components.tcss` |
| Palette: truecolor, xterm number and 16-colour name of each colour | `src/bodyshell/palette/light.json`, `dark.json` |
| Textual themes, 256-colour and reverse-video filters | `src/bodyshell/theme.py` |
| Settings and their file (`settings.toml`) | `src/bodyshell/settings.py` |
| What the terminal says: colour depth, `NO_COLOR`, ASCII, language, background | `src/bodyshell/terminal.py` |
| Unicode and ASCII characters | `src/bodyshell/symbols.py` |
| English and French | `src/bodyshell/i18n.py`, `src/bodyshell/locales/en.toml`, `fr.toml` |
| Tests | `tests/` (pytest and Textual's Pilot) |

<!-- @bodyshell:if agents -->
The Agent page is in `src/bodyshell/pages/agent.py`; its components, its events, its session and the demo agent are in
`src/bodyshell/agents/`, their look in `agents/agents.tcss`, their tests in `tests/test_agent_*.py` (marked `agents`).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
The component gallery is in `src/bodyshell/pages/components.py`, its tests in `tests/test_gallery.py` (marked
`gallery`: `uv run pytest -m "not gallery"` leaves them out).
<!-- @bodyshell:end -->

## Stack

| Part | Version | Role |
|---|---|---|
| Python | 3.12 or newer | Language (`tomllib` reads the settings) |
| Textual | 8.2 (8.2.8 in `uv.lock`) | Widgets, layout, TCSS, themes, keys and mouse, test harness |
| Rich | 15 (through Textual) | Colours and their downgrade to 256 or 16 colours |
| uv, uv_build | 0.13 | Project, lock file and build backend |
| pytest, pytest-asyncio | 9.2, 1.5 | Tests (`asyncio_mode = "auto"`, warnings are errors) |

## Theme

`docs/tokens.md` lists the nine colours of the palette with their light and dark values and the texts that must stay
readable on them; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a
change. The values are those of the shell all the terminal templates share:

| Colour | TCSS variable | Light | Dark | 16 colours | Role |
|---|---|---|---|---|---|
| `background` | `$background` | `#f4f5f7` (255) | `#1c1f25` (234) | the terminal's own | The app's background |
| `surface` | `$surface` | `#ffffff` (231) | `#252930` (235) | the terminal's own | Cards, dialogs, the selected row of an inactive list |
| `text` | `$text` | `#1f2329` (235) | `#d5d7db` (188) | the terminal's own | Text |
| `text-muted` | `$text-muted` | `#5b636e` (241) | `#9aa1ab` (247) | bright black | Hints, the status bar, inactive tabs |
| `accent` | `$accent` | `#2f6a85` (24) | `#79b4cf` (110) | cyan | The current page, focus, selection |
| `success` | `$success` | `#1d7350` (23) | `#5fc49a` (78) | green | Done, valid |
| `warning` | `$warning` | `#8a5a00` (94) | `#e2b552` (179) | yellow | Needs a look |
| `danger` | `$danger` (also `$error`) | `#b02e26` (124) | `#ee8077` (210) | red | Errors, deleting |
| `border` | `$border-blurred` | `#c9cdd4` (252) | `#3b4049` (238) | bright black | Borders and rules |

The number in brackets is the xterm colour a 256-colour terminal gets. Textual's `$border` is the border of the focused
widget, the accent; the selected row of a focused list is `$background` on `$accent`.

- **Truecolor**: the themes `shell-light` and `shell-dark`.
- **256 colours**: the same themes, and a line filter (`Xterm256`) that draws each palette colour with its own xterm
  number; other colours are rounded by Rich.
- **16 colours**: the themes `shell-ansi-light` and `shell-ansi-dark`, which keep the terminal's own background and
  text; a filter (`ReverseSelection`) draws the selection in reverse video.
- **`NO_COLOR`**: the 16-colour themes, then Textual removes every colour; bold, underline and reverse video stay.
- **"System"** picks the dark or the light theme from `COLORFGBG` where the terminal sets it, else dark (Textual cannot
  ask the terminal for its background).

To change a colour, edit both palette files (its truecolor value and its xterm number), then run the tests and
`verify`.

## Appearance settings

All of them are on the **Appearance** page, apply at once and are saved in `settings.toml`, in the app's
configuration folder: `%APPDATA%\bodyshell` on Windows, `$XDG_CONFIG_HOME/bodyshell` or `~/.config/bodyshell` on
Linux, `~/Library/Application Support/bodyshell` on macOS (`BODYSHELL_CONFIG_DIR` points it at another folder).

| Setting | Key | Values | Default |
|---|---|---|---|
| Theme | `theme` | `system`, `dark`, `light` | `system` |
| Language | `language` | `system`, `en`, `fr` | `system` |
| Symbols | `symbols` | `unicode`, `ascii` | `unicode` |
| Navigation pane unfolded | `pane` | `true`, `false` (Ctrl+B) | `true` |

Good to know:

- A missing or unreadable file gives the defaults, and a value the app does not know gives the default of that
  setting. The file is written beside itself, then moved over, so that a crash never leaves half a file.
- "Restore the defaults" keeps the language and the fold of the navigation pane.
- The colour depth is shown, not chosen: it comes from the terminal (see the variables above).
- ASCII symbols also come on with `BODYSHELL_ASCII=1` or in a terminal whose output is not UTF-8; the Appearance page
  then says so.

## Keys

| Key | Action |
| --- | --- |
| ↑ ↓, or k j | move in a list or between settings |
| ← → | change the value of a setting |
| Enter, Space | open the page, press the button, tick the box |
| Tab, Shift+Tab | move the focus between the pane and the content, then between the controls of the page |
| 1 … 9 | open the page with this number in the pane |
| Ctrl+B | fold or unfold the navigation pane (it folds by itself below 70 columns) |
| Ctrl+P | search actions for the focused control, the page and the app. Use ↑ ↓ to select, Enter to run or Esc to close. |
| Esc | close the dialog or the help; otherwise go back to the pane |
| ? | the help: every key, in a dialog |
| q, Ctrl+C | quit (q only when no field has the focus) |

A click opens a page or presses a control, the wheel scrolls the content. Below 60 × 20 the app shows only a notice
and comes back as soon as there is room. On leaving, even after an error or on Ctrl+C, Textual gives the terminal back
as it was: main screen, cursor, line mode, colours, mouse and keyboard modes off. After an error it then prints the
error, and the app ends with code 1. `tests/test_restore.py` checks all of it in a pseudo-terminal (Linux and macOS).

## Translations

The interface is in English and in French. The language follows the system by default ("System": `LC_ALL`,
`LC_MESSAGES`, `LANG`, then Windows' own language) and falls back on English when it is not French; it is chosen in
**Appearance > Language**, and the texts change at once.

Every text is a key of `src/bodyshell/locales/en.toml` and `fr.toml`, read with `t("section.key")`; a value in
braces is filled in by the code (`t("home.title", app=APP_NAME)`). To add a text, add its key to both files and call
`t`. Three tests keep them in step: both files have the same keys and the same braces, every key the code asks for
exists, and every key is used. To add a language, see the head of `src/bodyshell/i18n.py`.

## Components

The base components are in `src/bodyshell/components/`, one module each, styled by `components/components.tcss` on
the theme's variables, each usable with the keyboard and covered by a test in `tests/test_components.py`. Each tells
the status bar the keys it answers (`HINTS`, the keys of their texts in the catalogues).
<!-- @bodyshell:if gallery -->
The **Components** page shows them all, live.
<!-- @bodyshell:end -->

| Component | Class (module) | Keys |
|---|---|---|
| Selectable list | `SelectList` (`select_list.py`), on Textual's `OptionList` | ↑ ↓ or k j, Enter or Space picks |
| Table | `Table` (`table.py`), on Textual's `DataTable`, row cursor | ↑ ↓ or k j, Enter picks |
| Text field | `TextField` (`text_field.py`), on Textual's `Input` | every printable key, Enter submits |
| Checkbox | `CheckBox` (`checkbox.py`), `[✓] Label` (`[x]` in ASCII) | Enter or Space ticks |
| Tabs | `TabView` and `TabPane` (`tabs.py`), on Textual's `TabbedContent` | ← → on the tabs |
| Dialog with a confirmation | `ConfirmDialog` (`dialog.py`), a screen, with two `ActionButton` | ← → or Tab, Enter answers, Esc cancels |
| Progress bar | `ProgressBar` (`progress_bar.py`), `████░░░░  50%` (`[##--]` in ASCII) | (shows `progress`, 0.0 to 1.0) |
| Spinner | `Spinner` (`spinner.py`), a turning braille dot (a turning line in ASCII) | (turns while `spinning`) |
| Notification | `toast(widget, message)` (`notification.py`), over Textual's `notify` | (goes away by itself) |
| Button (settings, dialogs) | `ActionButton` (`button.py`), `[ Restore the defaults ]` | Enter or Space presses |
| Radio buttons in a row (settings) | `Choice` (`choice.py`), `( ) A   (•) B` | ← → change, Enter takes the next |
| List that opens (settings) | `Dropdown` (`dropdown.py`), `[ English ▾ ]` | ← → change, Enter opens |

### Components one by one

Each component is also an item of the template's registry, by its name: `list`, `table`, `text-field`, `checkbox`,
`tabs`, `dialog`, `progress-bar`, `spinner`, `toast`, `button`, `radio-group` and `select`, and the Agent page's
`conversation`, `message`, `composer`, `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff`
and `code-block`, with `agent-model` (the conversation's data, which they share) and `agent-demo` (the demo). The base
components come with every project. In a project without the Agent page, `npx create-bodyshell add conversation
composer` brings those components, the ones they need, their texts and their stylesheet, without the page. Another
Textual 8.2 project set up with uv takes them too (`npx create-bodyshell add list --stack textual`): see [Installing a
textual component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-textual-component).
<!-- @bodyshell:if agents -->

## Agent page

Press Ctrl+P to see the actions for the composer, conversation or approval. The list also explains
unavailable actions. During a demo reply, choose **Simulate error**, or stop with Esc. Choose
**Resume reply** to replay the interrupted script in a new assistant turn. The earlier turn and the
draft stay in place. The demo asks for approval again unless that tool was always allowed.

The Agent page comes second in the pane. The conversation takes the room on top and scrolls; the composer is pinned
below it: a rule, the field (one line, growing to five) and a status line with the model's name, how full its context
is and what the agent does (`demo-model · 12.4k / 200k (6%) · writing…`). No component calls a model: each draws the
state it is given, and the page changes that state as events arrive.

### Components

Eleven components, each in its own file of `src/bodyshell/agents/`, styled by `agents.tcss` and covered by a test in
Unicode and in ASCII (`tests/test_agent_components.py`).

| Component | Class | What it shows |
|---|---|---|
| Conversation | `Conversation` | the turns; follows the latest line while the reader is at the bottom, lets go when they scroll up (a `↓ new` mark then shows when something arrives), End comes back |
| Message | `Message` | one turn: `You` or `Assistant`, then its blocks indented by two columns |
| Streaming text | `StreamingText` | text that arrives in pieces, with `▍` at its end while it comes; fenced code in it becomes a code block |
| Reasoning | `Reasoning` | `Thinking… 3 s`, then folded as `▸ Thought for 4 s`; unfolded, its text |
| Tool call | `ToolCall` | state mark, tool name, summary of its arguments, duration on the right; unfolded, its arguments and its result (twelve lines at most, then `… 8 more lines`) |
| Approval | `Approval` | the card where the agent asks before a tool runs: the tool, what it touches, the risk, Allow once, Always allow, Deny; once answered, a note on the tool's line |
| Plan | `Plan` | `Plan 1/3`, each task with its mark |
| Diff | `Diff` | the path, `+2 -1`, then the lines with their numbers, `+` added, `-` removed |
| Code block | `CodeBlock` | the language above, line numbers, no colouring |
| Composer | `Composer` | `>` and the field, with its placeholder (and why it takes no text while the agent answers) |
| Status line | `StatusLine` | model, context used over its limit (`warning` from 80 %, `danger` from 95 %), the agent's state |

Marks: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in ASCII); folded `▸`, unfolded
`▾`, text still arriving `▍`, more below `↓` (`> v _ v`). Lines that cannot wrap (a tool's summary, code, a diff) are
cut at the right edge with an ellipsis; nothing scrolls sideways.

### Events

The page keeps the conversation as plain data (`Chat`, in `agents/events.py`) and `apply(chat, event, now)`, a pure
function, gives the next one: the tests feed it events without a clock or a terminal (`tests/test_agent_events.py`).

| Event | What changes |
|---|---|
| `TurnStarted(who, text)` | a turn starts (`user` or `assistant`) |
| `ReasoningPiece(text)`, `ReasoningEnded()` | the reasoning grows; then it folds, with how long it took |
| `TextPiece(text)` | the answer grows |
| `PlanSet(tasks)` | the plan is replaced |
| `ToolStarted(id, name, summary, arguments)` | a tool call appears, running |
| `ApprovalAsked(id, tool, touches, risk)` | the agent waits for an answer, unless the tool is always allowed |
| `ApprovalAnswered(id, answer)` | the person's answer: `once`, `always`, `deny` (sent by the page) |
| `ToolEnded(id, state, result, duration)` | the call takes its final state; its result is `TextResult`, `DiffResult` or `CodeResult` |
| `UsageSet(used, limit)` | the context meter moves |
| `TurnDone()`, `TurnStopped()`, `TurnFailed(message)` | the turn ends and the composer takes text again |

### Plugging a real agent in

The demo (`agents/demo.py`) is a script of events, each after a wait, played on a clock: the first message plays a
sample exchange that asks before editing a file, the next ones a shorter exchange that calls the same tool (with
Always allow, it then runs without asking). Its sample texts are data in that file, in English only.

To plug your own agent in, write a class with the members of `AgentSource` (`agents/session.py`) and make
`AgentPage.SOURCE` (`pages/agent.py`) build it:

- `model` and `context_limit`, for the status line;
- `send(text, emit)` starts an answer and reports it by calling `emit(event)` with the events above, on the app's
  thread (from a thread worker, through `app.call_from_thread(emit, event)`);
- `answer(id, answer)` receives the person's answer to an approval: go on, or cancel the call on `deny`;
- `stop()` ends the answer in progress, then emits `TurnStopped()`.

The template holds no network code and no key. Always allow lasts until the app closes; it is not saved in
`settings.toml`.

### Keys

| Where | Key | Action |
|---|---|---|
| Composer | Enter | send the message |
| | Ctrl+J, or Alt+Enter where the terminal reports it | add a line |
| | ↑ in an empty composer | bring back the last message sent |
| | Esc | stop the answer in progress; with none, go back to the pane |
| | Tab | go to the conversation |
| | PgUp, PgDn | scroll the conversation |
| Conversation | ↑ ↓, or k j | move between the blocks that fold (reasoning, tool calls) |
| | Enter, Space | fold or unfold the block |
| | PgUp, PgDn | scroll |
| | End | go to the latest line and follow it again |
| | Tab | go to the composer |
| Approval | ← → then Enter | choose and answer |
| | y, a, n | allow once, always allow, deny |
| | Esc | stop the answer: the tool call is cancelled |

The composer has the focus when the page opens. While a message is being written, letters, digits and `?` go into it;
`q`, the page numbers and the help work from the conversation and the pane, and Ctrl+C always quits. While the agent
answers, the composer takes no text and says why; it keeps `q` and the digits from acting, and leaves `?` to the help.
An approval takes the focus when it comes, and gives it back to the composer once answered.
<!-- @bodyshell:end -->

## Adding a page

1. Create `src/bodyshell/pages/my_page.py` with a class that derives from `Page` (`pages/base.py`), sets `TITLE_KEY`
   to the key of its name and composes its content. Give it `can_focus=False` when it has controls: ↑ ↓ then move
   between them; without controls, the page takes the focus itself and ↑ ↓ scroll it.
2. Add `("my-page", MyPage)` to `PAGES` in `src/bodyshell/pages/__init__.py`, where it should appear in the pane
   (the number keys follow this order).
3. Add the page's texts to both `locales/en.toml` and `locales/fr.toml`.
4. Style it in `app.tcss`, with the theme's variables.

For a saved setting, add a field to `Settings` (`src/bodyshell/settings.py`, with its line in `dumps` and its check in
`load`), and change it with `await self.shell.change(my_setting=value)` from the page.

## Renaming the app

| What | Where |
|---|---|
| Name of the distribution and of the command | `pyproject.toml`: `name`, `[project.scripts]`, `module-name` |
| Name of the package (its folder) | `src/bodyshell/`, and the imports in `tests/` |
| Name shown, mark, settings folder | `src/bodyshell/__init__.py`: `APP_NAME`, `APP_MARK`, `APP_SLUG` |
| Environment variables | `src/bodyshell/__init__.py`: `CONFIG_DIR_VARIABLE`, `ASCII_VARIABLE` |
| Lock file | `uv lock` after renaming the distribution |
| Version | `pyproject.toml`: `version` (shown on the About page) |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell` (whatever the case) in the project finds all these places. create-bodyshell already made
these changes for the name given when the project was created.

## Differences from the shared shell

What the template does where `docs/tui-shell.md` of the Bodyshell repository leaves a choice, or where Textual asks
for another way:

- Colour depth: a `TEXTUAL_COLOR_SYSTEM` set by the user wins over `COLORTERM`, `WT_SESSION` and `TERM`.
- "System" theme: from `COLORFGBG` only, else dark: Textual does not ask the terminal for its background.
- Box titles: Textual draws `┌─ Pages ──`, with a line before the title (`┌ App shell ──` in the drawings).
- Reverse video in 16 colours: Textual 8.2 turns `text-style: reverse` into swapped colours, which shows nothing on
  the terminal's own colours, so a line filter marks the selection instead.
- A terminal "without UTF-8" is one whose output encoding is not UTF-8; output that is not a terminal is not judged.
- Scrollbars: Textual draws the ends of a thumb with block characters; in ASCII the app draws them with spaces on the
  thumb's colour.
<!-- @bodyshell:if agents -->
- Agent page (`docs/tui-agent.md`): the composer's placeholder says why it takes no text while the agent answers
  (`The agent is answering…`), where the 120 × 40 drawing leaves it empty; while the agent answers, the composer and
  the approval keep `q` and the digits from acting; the conversation's ↑ ↓ start from the latest block that folds;
  tool calls carry no fold mark, as in the drawings.
<!-- @bodyshell:end -->

## Third-party licences

The template is under the MIT licence (`LICENSE`). Textual and Rich are under the MIT licence, and the libraries they
bring keep their own (MIT, BSD-2-Clause, PSF-2.0): the details are in `THIRD_PARTY_NOTICES.md`, to ship with what you
distribute.
