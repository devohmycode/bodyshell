# Bodyshell, an Ink terminal template

A terminal application template ready to use, on Ink 8, React 19 and TypeScript: a header, a navigation pane that
folds, a content area that scrolls, a status bar with the keys that work where the focus is, light and dark themes on
a nine-colour palette with its 256-colour, 16-colour and no-colour fallbacks, ASCII symbols for terminals without
Unicode, settings kept in `settings.toml`, English and French, and nine base components. It follows the shell that
the four terminal templates of create-bodyshell share (`ink`, `textual`, `ratatui`, `bubbletea`): same layout, same
keys, same palette, same settings file.
<!-- @bodyshell:if agents -->

It also has an Agent page, second in the pane: a conversation with an AI agent and what it does (reasoning, plan,
tool calls and their approvals, diffs and code), with a composer pinned to the bottom. A demo plays a sample exchange
until you plug your own agent in ([Agent page](#agent-page)).
<!-- @bodyshell:end -->

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack ink --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `agent` | `core`, `agents`: an AI agent app |
| `full` | every module: the Agent page and the component gallery |

| Module | What it brings |
| --- | --- |
| `core` | header, foldable navigation pane, content area, status bar, help, Home, Appearance and About pages, the palette and its fallbacks, ASCII symbols, `settings.toml`, English and French, the nine base components (always there) |
| `agents` | the Agent page, second in the pane: the conversation, the composer and its status line, eleven components, the events and the function that applies them, the demo that plays them, their texts and tests |
| `gallery` | the Components page, which shows the nine base components live, and its test |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

It needs Node.js 22.12 or newer (Ink 8 asks for Node 22; 22.12 is where JSON modules, which hold the palette, stopped
being experimental).

```bash
npm install          # once, and again after package.json changes
npm run dev          # builds, then runs the app in this terminal
npm start            # runs the last build (dist/cli.js)
npm run build        # type-checks (strict) and compiles src/ into dist/
npm test             # compiles src/ and test/, then runs the rendering tests with node --test
npm link             # puts the bodyshell command on your PATH
```

The app takes the terminal's alternate screen and gives it back as it was when it ends: on q, on Ctrl+C, and after a
crash. It needs an interactive terminal; with its input or output redirected it says so and stops.

Environment variables that help while developing:

| Variable | Effect |
|---|---|
| `BODYSHELL_CONFIG_DIR` | Keeps `settings.toml` in this folder (to try things without touching yours; the tests use it) |
| `BODYSHELL_ASCII=1` | Draws with ASCII symbols for this run, whatever the setting says |
| `NO_COLOR` (any value) | Turns every colour off; emphasis falls back on bold, underline and reverse video |
| `COLORTERM=truecolor` or `24bit`, or `WT_SESSION` | Truecolor (`WT_SESSION` is set by Windows Terminal, which draws 24-bit colours but sets neither `COLORTERM` nor `TERM`); else `TERM` holding `256` gives 256 colours; else the 16 colours of the terminal |
| `LC_ALL`, `LC_MESSAGES`, `LANG` | The language "System" picks (French when they say `fr`, English otherwise) |
| `COLORFGBG` | The terminal's background, which the "System" theme follows when the terminal sets it |

## What the template holds

| Part | Where |
|---|---|
| The command: sets the colour depth, then loads the app | `src/cli.ts` |
| Start and end: environment, settings, alternate screen, giving the terminal back after a crash | `src/main.tsx` |
| Name, mark, settings folder and version of the app | `src/app-info.ts` |
| Shell: layout, keys that work everywhere, focus, settings, notifications, dialogs | `src/shell/app.tsx` |
| Header, navigation pane, status bar, help, content area that scrolls | `src/shell/header.tsx`, `nav-pane.tsx`, `status-bar.tsx`, `help.tsx`, `scroll-view.tsx` |
| What the shell gives the pages (`useShell`, `usePageControls`) | `src/shell/context.tsx` |
| Pages and their order in the pane | `src/pages/index.ts`, `src/pages/home.tsx`, `appearance.tsx`, `about.tsx` |
| The palette, light and dark, with its 256-colour values | `src/theme/light.json`, `src/theme/dark.json` |
| The palette at each colour depth, the looks of selection and emphasis | `src/theme/palette.ts` |
| Unicode and ASCII symbols, cutting texts to a width | `src/theme/symbols.ts` |
| Coloured text (`T`), framed box with a title (`Frame`), rule | `src/ui.tsx` |
| What the terminal can do and what the system prefers | `src/terminal.ts` |
| Settings and their file (`settings.toml`) | `src/settings.ts` |
| English and French | `src/i18n/en.ts`, `src/i18n/fr.ts`, `src/i18n/index.ts`; the names of the settings' values, `src/i18n/names.ts` |
| Base components | `src/components/` |
| Rendering tests | `test/` |

<!-- @bodyshell:if agents -->
The Agent page is in `src/pages/agent.tsx`; its components, events, demo and session in `src/agent/` ([Agent
page](#agent-page)); its tests in `test/agent-*.test.ts*`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
The Components page is in `src/pages/components.tsx`, its test in `test/gallery.test.tsx`.
<!-- @bodyshell:end -->

## Stack

| Part | Version | Role |
|---|---|---|
| Node.js | 22.12 or newer | Runtime |
| Ink | 8.0 | React for the terminal: layout (Yoga), input, alternate screen |
| React | 19.3 | Components and state |
| TypeScript | 6.0 (strict) | Language; `tsc` builds and type-checks |
| smol-toml | 1.9 | Reads `settings.toml` |
| ink-testing-library | 4.0 | Renders the app to frames in the tests |
| node:test | built into Node.js | Runs the tests, without another test runner |

## Theme

`docs/tokens.md` lists every colour of the light and dark palettes with its line and the texts that must stay readable
on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a change.

The palette has nine colours, named as in the other terminal templates. `src/theme/light.json` and `dark.json` give
each one in truecolor (`colors`) and as the nearest of the 256 colours (`ansi256`); `src/theme/palette.ts` turns them
into what Ink draws at the terminal's depth.

| Name | Role | Light | Dark | 16 colours |
|---|---|---|---|---|
| `background` | the app's background | `#f4f5f7` (255) | `#1c1f25` (234) | the terminal's own |
| `surface` | cards, dialogs, notifications, the selected row of a list without the focus | `#ffffff` (231) | `#252930` (235) | the terminal's own |
| `text` | text | `#1f2329` (235) | `#d5d7db` (188) | the terminal's own |
| `text-muted` | hints, the status bar, inactive tabs | `#5b636e` (241) | `#9aa1ab` (247) | bright black |
| `accent` | the current page, focus, selection, links | `#2f6a85` (24) | `#79b4cf` (110) | cyan |
| `success` | done, valid | `#1d7350` (23) | `#5fc49a` (78) | green |
| `warning` | needs a look | `#8a5a00` (94) | `#e2b552` (179) | yellow |
| `danger` | errors, deleting | `#b02e26` (124) | `#ee8077` (210) | red |
| `border` | borders and rules | `#c9cdd4` (252) | `#3b4049` (238) | bright black |

The selected row of the focused list is `background` on `accent`. In 16 colours the app keeps the terminal's own
background and text, so that they always contrast, and shows the selected row in reverse video; without colour
(`NO_COLOR`), emphasis is bold and selection is reverse video.

Ink's colours come from chalk, which reads its depth once, when it loads. `src/cli.ts` therefore works out the depth
first (`NO_COLOR`; then truecolor from `COLORTERM` or `WT_SESSION`; then 256 colours from `TERM`; else 16), sets
`FORCE_COLOR` to match, and only then loads the app.

## Appearance settings

All of them are on the **Appearance** page, apply at once and are saved in `settings.toml`, in the app's
configuration folder: `%APPDATA%\bodyshell` on Windows, `$XDG_CONFIG_HOME/bodyshell` or `~/.config/bodyshell` on
Linux, `~/Library/Application Support/bodyshell` on macOS, or the folder `BODYSHELL_CONFIG_DIR` names.

| Setting | Key | Values | Default |
|---|---|---|---|
| Theme | `theme` | `system`, `dark`, `light` | `system` |
| Language | `language` | `system`, `en`, `fr` | `system` |
| Symbols | `symbols` | `unicode`, `ascii` | `unicode` |
| Navigation pane unfolded | `pane` | `true`, `false` (Ctrl+B) | `true` |

Good to know:

- A missing or unreadable file gives the defaults, and a value the app does not know gives its default. The file is
  written beside itself first and then moved over, so that a crash never leaves half a file. When it cannot be
  written, a notification says why and the change still applies for this run.
- "System" picks the dark or the light theme from `COLORFGBG` when the terminal sets it, else dark: Ink cannot ask the
  terminal for its background.
- "System" for the language reads `LC_ALL`, `LC_MESSAGES` then `LANG` (and the user's language on Windows), and
  falls back on English when it is not French.
- The symbols are ASCII whatever the setting when `BODYSHELL_ASCII=1` is set or the locale does not say UTF-8
  (`LC_ALL`, `LC_CTYPE`, `LANG`; Windows consoles always take Unicode). The page says so under the setting.
- The colour depth is shown, not chosen: it is the terminal's.
- "Restore the defaults" brings back the theme and the symbols, and keeps the language and the fold of the pane.

## Keys

The keyboard does everything; the status bar shows the keys that work where the focus is, and ? lists them all.

| Key | Action |
|---|---|
| ↑ ↓, or k j | move in a list or between settings; scroll a page without controls |
| ← → | change the value of a setting, switch tabs |
| Enter, Space | open the page, press the button, tick the box |
| Tab, Shift+Tab | move the focus between the pane and the content, then between the controls of the page |
| 1 … 9 | open the page with this number in the pane |
| PgUp, PgDn | scroll the page |
| Ctrl+B | fold or unfold the navigation pane |
| Ctrl+P | search actions for the current focus, page and app. ↑ ↓ select, Enter runs, Esc closes |
| Esc | close the dialog or the help; otherwise go back to the pane |
| ? | the help: every key, in a dialog |
| q, Ctrl+C | quit (q only when no field has the focus) |

The pane folds by itself below 70 columns and comes back when the terminal widens, unless you folded it. Below
60 × 20 the app shows only that the terminal is too small, and comes back as soon as there is room.
<!-- @bodyshell:if agents -->

The Agent page has keys of its own; [Agent page](#agent-page) lists them.
<!-- @bodyshell:end -->

## Languages

The interface is in English and in French; English is the default, and the language is chosen on the
**Appearance** page (System, English, Français). Texts change at once.

Every text lives in `src/i18n/en.ts` (the reference) and `src/i18n/fr.ts` under the same key, and is shown through
`t('key')`, or `t('key', { name })` when it holds a value (`{name}` in the text). `fr.ts` is typed from `en.ts`, so a
missing French text does not compile; `test/i18n.test.tsx` also checks that both languages hold the same
placeholders, that every key is named somewhere in `src/`, and that every `t('…')` names a key that exists. A key
chosen from a value is written out in a table (`MODE_NAME`, `DEPTH_NAME` in `src/i18n/names.ts`) rather than built
from a string, so that the test finds it. Each text is alone on its line, as `'key': 'text'`: `create-bodyshell add`
reads and writes the catalogues that way.

To add a language, add its catalogue beside `fr.ts`, list it in `CATALOGS` and in `LANGUAGES` (`src/settings.ts`),
and give it a name (`language.xx`) and an option on the Appearance page.

## Components

Each component of `src/components/` is a function component driven by props: the value it shows and changes is a
prop with an `onChange` callback, and `focused` says whether it takes the keys (`useInput` with `isActive`). Texts
come from the caller; colours and symbols from `useUi()`.
<!-- @bodyshell:if gallery -->
The **Components** page shows them all, live.
<!-- @bodyshell:end -->

| Component | File | Keys |
|---|---|---|
| Selectable list | `select-list.tsx` | ↑↓ k j, Home, End, Enter or Space chooses |
| Table | `table.tsx` | ↑↓ k j, Home, End, Enter or Space chooses |
| Text field | `text-field.tsx` | every printable key, ← → Home End, Backspace, Delete, Enter submits |
| Checkbox | `checkbox.tsx` | Space or Enter |
| Tabs | `tabs.tsx` | ← → h l, Home, End |
| Dialog, with a confirmation | `dialog.tsx` (opened by the shell: `useShell().openDialog`) | ← → or Tab between buttons, Enter, Esc |
| Progress bar | `progress-bar.tsx` | (shows a value) |
| Spinner | `spinner.tsx` | (turns while active) |
| Notification that goes away by itself | `toast.tsx` (shown by the shell: `useShell().notify`) | |
| Radio buttons, drop-down value, button (for settings) | `choice.tsx`, `select.tsx`, `button.tsx` | ← → / Enter, Space |

`test/components.test.tsx` renders each one alone and drives it with the keyboard.

### Components one by one

Each component is also an item of the template's registry, by its name: `list`, `table`, `text-field`, `checkbox`,
`tabs`, `dialog`, `progress-bar`, `spinner`, `toast`, `button`, `radio-group` and `select`, and the Agent page's
`conversation`, `message`, `composer`, `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff`
and `code-block`, with `agent-model` (the conversation's data and its session, which they share) and `agent-demo`
(the demo). The base components come with every project. In a project without the Agent page, `npx create-bodyshell
add conversation composer` brings those components, the ones they need and their texts in both catalogues, without
the page. Another Ink 8 project in TypeScript takes them too (`npx create-bodyshell add list --stack ink`): see
[Installing an ink component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-ink-component).

<!-- @bodyshell:if agents -->
## Agent page

The Agent page comes second in the pane. The conversation takes the room on top and scrolls; the composer is pinned
to the bottom, under a rule, with a status line (the model's name, how full its context is, what the agent is doing).
No component calls a model: each draws the state it is given, and the page changes that state as events arrive.

Open the action list with Ctrl+P while writing a draft. Search for **Simulate a test failure** and press Enter.
After the failed call, choose **Resume run**. A new assistant turn shows the result alongside the earlier
error. The draft stays intact. The demo can also restart an interrupted exchange after Esc. Custom sources
offer these actions only when they implement the optional `simulateFailure` and `resume` methods.

| Component | File (`src/agent/components/`) | What it shows |
|---|---|---|
| Conversation | `conversation.tsx` | the turns; it follows the latest line while you are at the bottom, lets go when you scroll up (a `↓ new` mark then says something arrived), and End comes back |
| Message | `message.tsx` | one turn: who speaks (`You`, `Assistant`), then its blocks, indented by two columns |
| Streaming text | `streaming-text.tsx` | text that arrives in pieces, with `▍` at its end while it comes |
| Reasoning | `reasoning.tsx` | `Thinking… 3 s`, then folded as `▸ Thought for 4 s`; unfolded, its text |
| Tool call | `tool-call.tsx` | mark of its state, name, summary, note and duration on one line; unfolded, its arguments and result (twelve lines at most) |
| Approval | `approval.tsx` | the card that asks before a tool runs: the tool, what it touches, the risk, Allow once, Always allow, Deny |
| Plan | `plan.tsx` | the task list with its count (`Plan 1/3`) |
| Diff | `diff.tsx` | a change to a file: path, `+2 -1`, numbered lines with `+` and `-` |
| Code block | `code-block.tsx` | code with its language above and line numbers |
| Composer | `composer.tsx` | the field after `>`, one line growing to five, on the editing rules of the text field |
| Status line | `status-line.tsx` | model, context used over its limit (warning from 80 %, danger from 95 %), the agent's state |

A line that cannot wrap (a tool's summary, a line of code or of a diff) is cut at the right edge with an ellipsis;
the summary gives way first, so that the counts and the duration stay whole. Code between ``` fences in an answer is
shown as a code block; nothing else of Markdown is read.

### Events

The page keeps the conversation as plain data (`Conversation` in `src/agent/events.ts`), and `applyEvent` applies
one event to it. It is pure: the time the event came is one of its arguments, and the tests feed it events without a
clock or a terminal.

| Event (`type`) | What changes |
|---|---|
| `message` (who, text) | a turn starts |
| `reasoning` (text), `reasoning-end` | the reasoning grows; then it folds, with how long it took |
| `text` (piece) | the answer grows |
| `plan` (tasks and their states) | the plan is replaced where it stands |
| `tool-start` (id, name, summary, args) | a tool call appears, running |
| `approval` (id, tool, touches, risk) | the agent waits for an answer; the card takes the focus |
| `tool-end` (id, state, result, seconds) | the call takes its final state; its result is a text, a diff or code |
| `usage` (used, limit) | the context meter moves |
| `done`, `stopped`, `error` (message) | the turn ends and the composer takes text again |

The page adds one of its own, `answer` (id, decision), when you answer an approval. Always allow lasts until the app
closes: the next call of the same tool is answered at once, without a card. It is never saved.

### Plugging your agent in

The demo (`src/agent/demo.ts`) is a script of events, each after a wait on a clock; Deny plays the steps that cancel
the call, Esc stops it, and a second message plays a shorter exchange that calls the same tool again. Its exchange is
data in English only; the page's labels are in the catalogues.

An agent is an `AgentSource` (`src/agent/source.ts`): its model's name, and `start(message, emit)`, which sends events
through `emit` and returns a run you can `answer(id, decision)` and `stop()`. Give yours to the page by wrapping the
app in `src/main.tsx`, or by changing the source the page gives its session (`DemoSession` in `src/pages/agent.tsx`):

```tsx
import { AgentOptions } from './agent/session.js';
import { mySource } from './agent/my-source.js';

render(
  <AgentOptions.Provider value={{ source: mySource }}>
    <App env={env} settingsPath={file} initialSettings={settings} />
  </AgentOptions.Provider>,
  { alternateScreen: true, exitOnCtrlC: true, incrementalRendering: true },
);
```

```ts
export const mySource: AgentSource = {
  model: 'my-model',
  start(message, emit) {
    const controller = new AbortController();
    emit({ type: 'message', who: 'assistant', text: '' });
    streamAnswer(message, { signal: controller.signal, onText: (piece) => emit({ type: 'text', piece }) }).then(
      () => emit({ type: 'done' }),
      (error) => emit({ type: 'error', message: String(error) }),
    );
    return { answer: (id, decision) => tellTheAgent(id, decision), stop: () => controller.abort() };
  },
};
```

When the run stops, the page ends the turn at once and ignores what the run sends afterwards. The template holds no
network code and no key. The session (`src/agent/session.tsx`) lives as long as the app, so the conversation and the
answer in progress go on while another page is open.

### Keys

The composer has the focus when the page opens; the status bar shows the keys of the part that has the focus.

| Where | Key | Action |
|---|---|---|
| Composer | Enter | send the message |
| | Ctrl+J, or Alt+Enter where the terminal reports it | add a line |
| | ↑ in an empty composer | bring back the last message sent |
| | Esc | stop the answer in progress; with none, go back to the pane |
| | Tab | go to the conversation |
| Conversation | ↑ ↓ (k j) | choose among the blocks that fold (reasoning, tool calls) |
| | Enter, Space | fold or unfold the chosen block |
| | PgUp, PgDn | scroll (PgUp and PgDn also work from the composer) |
| | End | go to the latest line and follow it again |
| | Tab | go to the composer |
| Approval | ← → then Enter | choose and answer |
| | y, a, n | allow once, always allow, deny |
| | Esc | stop the answer: the tool call is cancelled |

While a message is written, letters, digits and ? go into the composer; q, the page numbers and the help work from the
conversation or the pane. While the agent answers, the composer takes no text (? opens the help, q does nothing) and,
waiting for an approval, says so. Ctrl+C always quits.

### Where it differs from the shared Agent page

- While the agent answers, the composer stays empty and the status line says what the agent does, as the shared
  drawing at 120 × 40 shows; the composer itself says `Waiting for your answer…` while an approval waits.
- A stopped turn ends with a `Stopped.` note, and an error with its message; the shared description only names the
  states of the status line.
<!-- @bodyshell:end -->

## Adding a page

1. Create `src/pages/my-page.tsx` with a component that returns its content, `width={textWidth}` from `useShell()`.
2. Declare its controls in focus order with `usePageControls(['list', 'button'])` (none for a page that only shows
   things: its content then takes the focus and scrolls), and give each control `focused={isFocused(i)}`. Wrap a
   control in `<Focusable focused={…}>` so that the content scrolls to it.
3. Add it to `PAGES` in `src/pages/index.ts`, with its title key; its place in the list is its number for 1 … 9.
4. Add the page's texts to `src/i18n/en.ts` and `src/i18n/fr.ts`.
5. Run `npm test`: the shell tests check that every page fits in 80 × 24.

A page that lays out the whole content area itself (a log over an input line, say) sets `fill: true` in `PAGES`: it
gets the area without margin or shared scrolling, `textHeight` rows high. A page whose state must outlive its visits
gives a provider as `keep`, which the shell keeps around every page. `usePageControls(kinds, { tabWithinPage, rules })`
names kinds of its own, with the keys the shell leaves to them (`help`, `quit`, `pages`, `esc`) and the hints the
status bar shows.

For a saved setting, add a field to `Settings` (`src/settings.ts`): its default, how `parseSettings` reads it and how
`formatSettings` writes it; change it with `useShell().update({ … })`.

## Renaming the app

| What | Where |
|---|---|
| Name of the package and of the command | `package.json`: `name`, `bin` (and `package-lock.json`, which `npm install` rewrites) |
| Name shown, mark of the header, version | `src/app-info.ts`: `APP_NAME`, `APP_MARK`, `APP_VERSION` (keep it equal to `package.json`'s version; a test checks it) |
| Settings folder | `src/app-info.ts`: `APP_DIR`, and the `BODYSHELL_CONFIG_DIR` variable in `src/settings.ts` |
| Variable for ASCII symbols | `src/terminal.ts`: `BODYSHELL_ASCII` |
| Texts that name the app | `src/i18n/en.ts`, `src/i18n/fr.ts` (`home.title`, the hints that name the variables) |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell` (whatever the case) in the project finds all these places. A terminal app has no icon of
its own: the terminal's is shown.

## Where this template differs from the shared shell

- The mouse is not read: Ink drops the mouse reports a terminal sends, so a click or the wheel does nothing. The
  keyboard does everything, as the shell asks.
- "System" theme: Ink cannot ask the terminal for its background, so the app reads `COLORFGBG`, else takes dark.
- PgUp, PgDn, Home and End scroll the content, which the shared key table does not list.

## Third-party licences

The template is under the MIT licence (`LICENSE`). The packages it runs with keep their licence: Ink, React, Yoga and
almost all of Ink's dependencies (MIT), signal-exit (ISC), smol-toml (BSD-3-Clause, whose text must travel with the
app). The details are in `THIRD_PARTY_NOTICES.md`, to ship with what you distribute.
