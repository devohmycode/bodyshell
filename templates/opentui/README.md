# Bodyshell, an OpenTUI terminal template

A terminal application template ready to use, on **OpenTUI** and **React**, in TypeScript, run by **Bun**: a header, a
navigation pane that folds, a content area that scrolls, a status bar that names the keys, the mouse, light and dark
themes that fall back to 256 colours, 16 colours or none, ASCII symbols for terminals without Unicode, settings kept
between launches, English and French, and nine base components. It follows the shell that every terminal template of
create-bodyshell shares, so a person who knows one finds their way in the others.
<!-- @bodyshell:if agents -->

It also has an Agent page, second in the pane: a conversation with an AI agent and what it does (reasoning, plan,
tool calls and their approvals, diffs and code), with a composer pinned to the bottom. A demo plays a sample exchange
until you plug your own agent in ([Agent page](#agent-page)).
<!-- @bodyshell:end -->

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack opentui --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `agent` | `core`, `agents`: an AI agent app |
| `full` | every module: the Agent page and the component gallery |

| Module | What it brings |
| --- | --- |
| `core` | header, foldable navigation pane, content area, status bar, help, the mouse, Home, Appearance and About pages, the palette and its fallbacks, ASCII symbols, `settings.toml`, English and French, the nine base components (always there) |
| `agents` | the Agent page, second in the pane: the conversation, the composer and its status line, eleven components, the events and the function that applies them, the demo that plays them, their texts and tests |
| `gallery` | the Components page, which shows the nine base components live, and its test |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

It needs [Bun](https://bun.sh) 1.3.14 or newer (1.4 or newer on Windows arm64). Bun is the runtime, the package
manager and the test runner here, and Node.js alone does not run the app: OpenTUI's native core is called through
Bun, and the app reads `settings.toml` with Bun's own TOML reader.

```bash
bun install          # once, and again after package.json changes
bun run dev          # runs the app in this terminal (q quits)
bun run typecheck    # type-checks src/ and test/ (strict)
bun test             # the rendering tests, on OpenTUI's test renderer
bun build src/main.tsx --compile --outfile build/bodyshell    # a single executable, which runs without Bun
```

The app takes the terminal's alternate screen and gives the terminal back as it was when it ends: on q, on Ctrl+C,
and after a crash, whose error is then printed. It needs an interactive terminal; with its input or output redirected
it says so and stops.

OpenTUI publishes its native library for Windows (x64, arm64), macOS (x64, arm64) and Linux (x64, arm64, with glibc
or musl), and tests it itself on Windows x64, macOS arm64 and Linux x64. This template was built and tested on
Windows 11 x64 with Bun 1.4.5: its tests on OpenTUI's test renderer, and the app itself, also as a single executable,
in a pseudo-terminal (start, keys, a saved setting, q, Ctrl+C, a crash). CI runs its tests on Linux and macOS too; the
app was not run there, nor looked at by eye in every terminal.

Environment variables that change it:

| Variable | Effect |
|---|---|
| `BODYSHELL_CONFIG_DIR` | Keeps `settings.toml` in this folder (to try things without touching yours; the tests use it) |
| `BODYSHELL_ASCII=1` | Draws with ASCII symbols for this run, whatever the setting says |
| `NO_COLOR` (any value) | Turns every colour off; emphasis falls back on bold, underline and reverse video |
| `COLORTERM=truecolor` or `24bit`, or `WT_SESSION` | Truecolor (`WT_SESSION` is set by Windows Terminal, which draws 24-bit colours but sets neither `COLORTERM` nor `TERM`); else `TERM` holding `256` gives 256 colours; else the 16 colours of the terminal |
| `LC_ALL`, `LC_MESSAGES`, `LANG` | The language "System" picks (French when they say `fr`, English otherwise); a locale that is not UTF-8 also asks for ASCII |
| `COLORFGBG` | The terminal's background, which the "System" theme follows until the terminal itself says what it is |

## Keys

The keyboard does everything; the mouse is a bonus. The status bar always shows the keys that work where the focus
is, and `?` lists them all.

| Key | Action |
| --- | --- |
| ↑ ↓, or k j | move in a list or between settings; scroll a page without controls |
| ← → | change the value of a setting, switch tabs |
| Enter, Space | open the page, press the button, tick the box |
| Tab, Shift+Tab | move the focus between the pane and the content, then between the controls of the page |
| 1 … 9 | open the page with this number in the pane |
| PgUp, PgDn | scroll the page |
| Ctrl+B | fold or unfold the navigation pane |
| Ctrl+P | search actions for the current focus, page and app. ↑ ↓ select, Enter runs, Esc closes; an action that cannot run now is marked unavailable, with the reason on the last line |
| Esc | close the dialog or the help; otherwise go back to the pane |
| ? | the help: every key, in a dialog |
| q, Ctrl+C | quit (q only when no field has the focus) |

A click opens a page of the pane or works a control (it presses a button, ticks a box, chooses a value, a row or a
tab) and gives it the focus; the wheel scrolls the content and the help. Dragging over a text highlights it, which is
OpenTUI's own selection; the template does nothing with it. While the app reads the mouse, selecting with the
terminal itself needs Shift held in most terminals.

The pane folds by itself below 70 columns and comes back when the terminal widens, unless you folded it. Below
60 × 20 the app shows only "The terminal is too small (60 × 20 at least)", and comes back as soon as there is room.
<!-- @bodyshell:if agents -->

The Agent page has keys of its own; [Agent page](#agent-page) lists them.
<!-- @bodyshell:end -->

## What the template holds

| Part | Where |
|---|---|
| The command: environment, settings, the renderer on the alternate screen, the terminal given back after a crash | `src/main.tsx` |
| Name, mark, settings folder and version of the app | `src/app-info.ts` |
| Shell: layout, keys that work everywhere, focus, settings, notifications, dialogs | `src/shell/app.tsx` |
| Header, navigation pane, status bar, help, content area that scrolls | `src/shell/header.tsx`, `nav-pane.tsx`, `status-bar.tsx`, `help.tsx`, `scroll-view.tsx` |
| What the shell gives the pages (`useShell`, `usePageControls`) | `src/shell/context.tsx` |
| Pages and their order in the pane | `src/pages/index.ts`, `src/pages/home.tsx`, `appearance.tsx`, `about.tsx` |
| Key names, and `useKeys` for a control that has the focus | `src/keys.ts` |
| The palette, light and dark, with its 256-colour values | `src/theme/light.json`, `src/theme/dark.json` |
| The palette at each colour depth, the looks of selection and emphasis | `src/theme/palette.ts` |
| The pass that holds each frame to the colour depth | `src/theme/depth.ts` |
| Unicode and ASCII symbols, cutting and wrapping texts | `src/theme/symbols.ts` |
| Coloured text (`T`), framed box with a title (`Frame`), rule | `src/ui.tsx` |
| What the terminal can do and what the system prefers | `src/terminal.ts` |
| Settings and their file (`settings.toml`) | `src/settings.ts` |
| English and French | `src/i18n/en.ts`, `src/i18n/fr.ts`, `src/i18n/index.ts`, `src/i18n/names.ts` |
| Base components, one per file | `src/components/` |
| Rendering tests | `test/` |

<!-- @bodyshell:if agents -->
The Agent page is in `src/pages/agent.tsx`; its components, events, demo and session in `src/agent/` ([Agent
page](#agent-page)); its tests in `test/agent-*.test.ts*`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
The Components page is in `src/pages/components.tsx`, its test in `test/gallery.test.tsx`.
<!-- @bodyshell:end -->

The shell fits in 80 × 24 (the pane 20 columns wide, 26 at 120 columns) and stays usable down to 60 × 20.

## Stack

| Part | Version | Role |
|---|---|---|
| Bun | 1.3.14 or newer (tested with 1.4.5) | Runtime, package manager, test runner (`bun test`), TOML reader |
| OpenTUI, `@opentui/core` | 0.9.13 | A native core (Zig) called from TypeScript: flexbox layout, rendering, keyboard, mouse, scroll box, text input, test renderer |
| `@opentui/react` | 0.9.13 | The React binding: `<box>`, `<text>`, `<scrollbox>`, `<input>`, `useKeyboard`, `useRenderer` |
| React | 19.3.1 | Components and state |
| TypeScript | 7.0.2 (strict) | Type check only (`tsc --noEmit`); Bun runs the TypeScript files as they are |

OpenTUI can be used in three ways: its core API (objects you create and change yourself), a React binding and a
Solid binding. This template uses the React binding. It needs nothing but Bun (the Solid binding needs a transform
preloaded through `bunfig.toml`), a theme or a language that changes redraws the whole interface without any code
of the template's own (the core API alone would need one), and its components read like those of the `ink`
template, which is React too. The three packages are pinned to exact versions, as OpenTUI's API still moves from one
0.9 release to the next.

## Theme

`docs/tokens.md` lists every colour of the light and dark palettes with its line and the texts that must stay readable
on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a change.

The palette has nine colours, named as in the other terminal templates. `src/theme/light.json` and `dark.json` give
each one in truecolor (`colors`) and as the nearest of the 256 colours (`ansi256`); `src/theme/palette.ts` turns them
into what OpenTUI draws at the terminal's depth.

| Name | Role | Light | 256 | Dark | 256 | 16 colours |
| --- | --- | --- | --- | --- | --- | --- |
| `background` | the app's background | `#f4f5f7` | 255 | `#1c1f25` | 234 | the terminal's own |
| `surface` | cards, dialogs, notifications, the text field, the selected row of a list without the focus | `#ffffff` | 231 | `#252930` | 235 | the terminal's own |
| `text` | text | `#1f2329` | 235 | `#d5d7db` | 188 | the terminal's own |
| `text-muted` | hints, the status bar, inactive tabs | `#5b636e` | 241 | `#9aa1ab` | 247 | bright black |
| `accent` | the current page, focus, selection, links | `#2f6a85` | 24 | `#79b4cf` | 110 | cyan |
| `success` | done, valid | `#1d7350` | 23 | `#5fc49a` | 78 | green |
| `warning` | needs a look | `#8a5a00` | 94 | `#e2b552` | 179 | yellow |
| `danger` | errors, deleting | `#b02e26` | 124 | `#ee8077` | 210 | red |
| `border` | borders and rules | `#c9cdd4` | 252 | `#3b4049` | 238 | bright black |

The selected row of the focused list is `background` on `accent`. In 16 colours the app keeps the terminal's own
background and text, so that they always contrast, and shows the selected row in reverse video; without colour
(`NO_COLOR`), emphasis is bold or underline and selection is reverse video.

The colour depth is the app's own decision (`colorDepth` in `src/terminal.ts`: `NO_COLOR`; then truecolor from
`COLORTERM` or `WT_SESSION`; then 256 colours from `TERM`; else 16), and three things make OpenTUI keep to it:

- The palette gives each colour in the form the depth takes: a 24-bit value, an index of the 256 colours, an index of
  the terminal's 16 colours, or the terminal's own text or background.
- The renderer is told to write the colours as they are given (`RENDERER_ENVIRONMENT` in `src/terminal.ts`, passed in
  `src/main.tsx`). Left to its own detection, OpenTUI turns the indexes into 24-bit values where it finds neither
  truecolor nor 256 colours (with `TERM=xterm`, for instance).
- Below truecolor, a pass over each finished frame (`src/theme/depth.ts`) holds every cell to the depth: the blank
  cells, which OpenTUI fills with a 24-bit white that is never seen, and a colour written by hand in a component. So
  `NO_COLOR` writes no colour code at all, which a test checks on what the app sends to the terminal.

Draw with the theme (`<T tone="accent">`, `theme.color.border`, `theme.selected`), never with a colour written in a
component, so that every fallback keeps working. Ask for reverse video only through `theme.selected`: OpenTUI
reverses a text properly only when both its colours are the terminal's own.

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
- "System" picks the dark or the light theme from the terminal's own background: OpenTUI asks the terminal for it
  and follows it when it changes, where the terminal says so. Until the terminal answers, and when it never does, the
  app reads `COLORFGBG`, else takes dark.
- "System" for the language reads `LC_ALL`, `LC_MESSAGES` then `LANG` (and the user's language on Windows), and
  falls back on English when it is not French.
- The symbols are ASCII whatever the setting when `BODYSHELL_ASCII=1` is set or the locale does not say UTF-8
  (`LC_ALL`, `LC_CTYPE`, `LANG`; Windows consoles always take Unicode). The page says so under the setting.
- The colour depth is shown, not chosen: it is the terminal's.
- "Restore the defaults" brings back the theme and the symbols, and keeps the language and the fold of the pane.

## Translations

The interface is in English and in French. The language follows the system by default (English when it is not
French) and is chosen on the **Appearance** page (System, English, Français). Texts change at once.

Every text lives in `src/i18n/en.ts` (the reference) and `src/i18n/fr.ts` under the same key, and is shown through
`t('key')`, or `t('key', { name })` when it holds a value (`{name}` in the text). `fr.ts` is typed from `en.ts`, so a
missing French text does not pass the type check; `test/i18n.test.tsx` also checks that both languages hold the same
placeholders, that every key is named somewhere in `src/`, and that every `t('…')` names a key that exists. A key
chosen from a value is written out in a table (`MODE_NAME`, `DEPTH_NAME` in `src/i18n/names.ts`) rather than built
from a string, so that the test finds it.

To add a language, add its catalogue beside `fr.ts`, list it in `CATALOGS` and in `LANGUAGES` (`src/settings.ts`),
and give it a name (`language.xx`) and an option on the Appearance page.

## Components

Each component of `src/components/` is a function component driven by props: the value it shows and changes is a
prop with an `onChange` callback, and `focused` says whether it takes the keys (`useKeys(focused, …)`). Texts come
from the caller; colours and symbols from `useUi()`.
<!-- @bodyshell:if gallery -->
The **Components** page shows them all, live.
<!-- @bodyshell:end -->

| Component | File | Keys | Mouse |
|---|---|---|---|
| Selectable list | `select-list.tsx` | ↑↓ k j, Home, End, Enter or Space chooses | a click selects a row |
| Table | `table.tsx` | ↑↓ k j, Home, End, Enter or Space chooses | a click selects a row |
| Text field | `text-field.tsx` (OpenTUI's `<input>`) | every printable key, ← → Home End, Backspace, Delete, Enter submits; a paste goes in whole | |
| Checkbox | `checkbox.tsx` | Space or Enter | a click ticks |
| Tabs | `tabs.tsx` | ← → h l, Home, End | a click opens a tab |
| Dialog, with a confirmation | `dialog.tsx` (opened by the shell: `useShell().openDialog`) | ← → or Tab between buttons, Enter, Esc | a click presses a button |
| Progress bar | `progress-bar.tsx` | (shows a value) | |
| Spinner | `spinner.tsx` | (turns while active) | |
| Notification that goes away by itself | `toast.tsx` (shown by the shell: `useShell().notify`) | | |
| Radio buttons, drop-down value, button (for settings) | `choice.tsx`, `select.tsx`, `button.tsx` | ← → / Enter, Space | a click chooses or presses |

`test/components.test.tsx` draws each one alone and works it with the keyboard and the mouse.

### Components one by one

Each component is also an item of the template's registry, by its name: `list`, `table`, `text-field`, `checkbox`,
`tabs`, `dialog`, `progress-bar`, `spinner`, `toast`, `button`, `radio-group` and `select`, and the Agent page's
`conversation`, `message`, `composer`, `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff`
and `code-block`, with `agent-model` (the conversation's data and its session, which they share) and `agent-demo`
(the demo). The base components come with every project. In a project without the Agent page, `npx create-bodyshell
add conversation composer` brings those components, the ones they need and their texts in both catalogues, without
the page. Another OpenTUI 0.9.13 project in TypeScript on Bun takes them too
(`npx create-bodyshell add list --stack opentui`): see
[Installing an opentui component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-opentui-component).
<!-- @bodyshell:if agents -->

## Agent page

The Agent page comes second in the pane. The conversation takes the room on top and scrolls; the composer is pinned
to the bottom, under a rule, with a status line (the model's name, how full its context is, what the agent is doing).
No component calls a model: each draws the state it is given, and the page changes that state as events arrive.

Ctrl+P lists the actions of the composer, the conversation or the approval. While no answer is in progress, **Simulate
a test failure** plays a test run whose tool call fails and ends the turn with an error; **Resume run** (search
"retry" also finds it) then plays the run again, and the tests pass. After Esc stops an answer, **Resume run** plays
the interrupted exchange again. The draft stays as it is. A source of your own offers these actions only when it
implements the optional `simulateFailure` and `resume` methods of `AgentSource`.

| Component | File (`src/agent/components/`) | What it shows |
|---|---|---|
| Conversation | `conversation.tsx` | the turns, in OpenTUI's scroll box; it follows the latest line while you are at the bottom, lets go when you scroll up (a `↓ new` mark then says something arrived), and End comes back |
| Message | `message.tsx` | one turn: who speaks (`You`, `Assistant`), then its blocks, indented by two columns |
| Streaming text | `streaming-text.tsx` | text that arrives in pieces, with `▍` at its end while it comes |
| Reasoning | `reasoning.tsx` | `Thinking… 3 s`, then folded as `▸ Thought for 4 s`; unfolded, its text |
| Tool call | `tool-call.tsx` | mark of its state, name, summary, note and duration on one line; unfolded, its arguments and result (twelve lines at most) |
| Approval | `approval.tsx` | the card that asks before a tool runs: the tool, what it touches, the risk, Allow once, Always allow, Deny |
| Plan | `plan.tsx` | the task list with its count (`Plan 1/3`) |
| Diff | `diff.tsx` | a change to a file: path, `+2 -1`, numbered lines with `+` and `-` |
| Code block | `code-block.tsx` | code with its language above and line numbers |
| Composer | `composer.tsx` | the field after `>`, one line growing to five, which draws its own cursor |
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

The demo (`src/agent/demo.ts`) is a script of events, each after a wait on the renderer's clock (`useClock()` in
`src/ui.tsx`, which the tests move by hand with `advance()`); Deny plays the steps that cancel the call, Esc stops it,
and a second message plays a shorter exchange that calls the same tool again. Its exchange is data in English only;
the page's labels are in the catalogues.

An agent is an `AgentSource` (`src/agent/source.ts`): its model's name, and `start(message, emit)`, which sends events
through `emit` and returns a run you can `answer(id, decision)` and `stop()`. Give yours to the page by wrapping the
app in `src/main.tsx`, or by changing the default in `src/agent/session.tsx`:

```tsx
import { AgentOptions } from './agent/session.tsx';
import { mySource } from './agent/my-source.ts';

createRoot(renderer).render(
  <Guard onError={crash}>
    <AgentOptions.Provider value={{ source: mySource }}>
      <App env={env} settingsPath={file} initialSettings={settings} />
    </AgentOptions.Provider>
  </Guard>,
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
| | ← → Home End, Backspace, Delete | move the cursor, erase; a paste goes in whole, its lines kept |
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
waiting for an approval, says so. Ctrl+C always quits. With the pane folded, Tab to the conversation, then a digit,
opens another page.

A click on the conversation or on the composer gives it the focus, a click on a choice of an approval answers it, and
the wheel scrolls the conversation.

### Where it differs from the shared Agent page

- While the agent answers, the composer stays empty and the status line says what the agent does, as the shared
  drawing at 120 × 40 shows; the composer itself says `Waiting for your answer…` while an approval waits.
- A stopped turn ends with a `Stopped.` note, and an error with its message; the shared description only names the
  states of the status line.
- The conversation is OpenTUI's scroll box, which sticks to its bottom: the wheel scrolls it too, and scrolling back
  down to the bottom follows the latest line again, as End does.
- The mouse works on the page (focus, answering an approval, the wheel); the shared description names keys only.
- The composer draws its cursor itself, as a cell in reverse video, at every colour depth, where the text field shows
  the terminal's own cursor in truecolor and 256 colours.
<!-- @bodyshell:end -->

## Adding a page

1. Create `src/pages/my-page.tsx` with a component that returns its content in a `<box flexDirection="column"
   width={textWidth}>`, `textWidth` from `useShell()`.
2. Declare its controls in focus order with `usePageControls(['list', 'button'])` (none for a page that only shows
   things: its content then takes the focus and scrolls), and give each control `focused={isFocused(i)}`. Wrap a
   control in `<Focusable index={i}>` so that the content scrolls to it and a click gives it the focus.
3. Add it to `PAGES` in `src/pages/index.ts`, with its title key; its place in the list is its number for 1 … 9.
4. Add the page's texts to `src/i18n/en.ts` and `src/i18n/fr.ts`.
5. Run `bun test`: the shell tests check that every page fits in 80 × 24 and at 60 × 20, in both languages.

A text of several lines takes `<T width={…}>`: its lines then break at spaces only. Without a width OpenTUI wraps the
text itself, and also breaks after a dot, a hyphen or a bracket.

For a saved setting, add a field to `Settings` (`src/settings.ts`): its default, how `parseSettings` reads it and how
`formatSettings` writes it; change it with `useShell().update({ … })`.

In a test, `renderApp()` (`test/helpers.tsx`) draws the app on a screen of a size, `press()` sends keys, `click()` and
`wheel()` the mouse, and `advance()` moves the clock: nothing waits for real time.

A page that scrolls what it needs to itself takes the whole content area with `fill: true` in `PAGES` (its height is
`useShell().textHeight`), and `keep` names a provider the shell keeps mounted around every page, for state that must
outlive the page's visits. `usePageControls(kinds, { tabWithinPage, rules })` keeps Tab among the page's own controls
and gives a kind of its own its keys: whether ?, q and the digits work there, whether Esc belongs to it, and the hints
of the status bar (`KeyRules` in `src/shell/context.tsx`).

## Renaming the app

| What | Where |
|---|---|
| Name of the package and of the command | `package.json`: `name`, `bin` (and `bun.lock`, which `bun install` rewrites) |
| Name shown, mark of the header, version | `src/app-info.ts`: `APP_NAME`, `APP_MARK`, `APP_VERSION` (keep it equal to `package.json`'s version; a test checks it) |
| Settings folder | `src/app-info.ts`: `APP_DIR`, and the `BODYSHELL_CONFIG_DIR` variable in `src/settings.ts` |
| Variable for ASCII symbols | `src/terminal.ts`: `BODYSHELL_ASCII` |
| Texts that name the app | `src/i18n/en.ts`, `src/i18n/fr.ts` (`home.title`, the hints that name the variables) |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell` (whatever the case) in the project finds all these places. A terminal app has no icon of
its own: the terminal's is shown.

## Differences from the shared shell

The shell is the one every terminal template of create-bodyshell follows. Where OpenTUI makes it differ:

- The 16 colours are written as the first sixteen of the 256-colour codes (`38;5;0` to `38;5;15`): OpenTUI has no
  other way to name a colour of the terminal's own palette.
- Reverse video is used only with the terminal's own text and background. In 16 colours a selected row is therefore
  plain reverse video, whatever the colour its text had.
- The text field is OpenTUI's own input. In truecolor and 256 colours it shows the terminal's cursor, in the accent
  colour; OpenTUI always gives that cursor a colour, so in 16 colours and without colour the field draws its cursor
  itself, as a cell in reverse video.
- PgUp and PgDn scroll the content, Home and End too on a page without controls, and the help scrolls on a screen too
  short for it; the shared key table does not list these.
- The frames of the content and of the help say where there is more with ↑ and ↓ in their borders (`^` and `v` in
  ASCII) rather than with OpenTUI's scroll bar, whose thumb is drawn with characters that ASCII lacks.

## Third-party licences

The template is under the MIT licence (`LICENSE`). The packages it runs with keep their licence: OpenTUI and its
React binding, React and their small dependencies (MIT), `diff` (BSD-3-Clause, whose text must travel with the app).
OpenTUI's native library, which comes in a package of its own for each system, is under MIT and LGPL-2.1-or-later: it
holds a decode-only build of FFmpeg, which the template does not use, and other libraries under licences of their
own. The details are in `THIRD_PARTY_NOTICES.md`, to ship with what you distribute.
