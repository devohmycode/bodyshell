# Bodyshell, a Rust Ratatui terminal template

A terminal application template ready to use, on **Ratatui** and **crossterm**: a header, a navigation pane that
folds, a status bar that names the keys, light and dark themes that fall back to 256 colours, 16 colours or none, ASCII
symbols for terminals without Unicode, settings kept between launches, English and French. It follows the shell that
every terminal template of create-bodyshell shares, so a person who knows one finds their way in the others.
<!-- @bodyshell:if agents -->

Its **Agent** page holds a conversation with an AI agent: streaming answers, reasoning, tool calls that ask before they
run, a plan, diffs and code, and a composer, on a demo that you replace with your own agent ([Agent page](#agent-page)).
<!-- @bodyshell:end -->

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack ratatui --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
<!-- @bodyshell:if agents -->
| `agent` | `core`, `agents` |
<!-- @bodyshell:end -->
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | header, foldable navigation pane, status bar, help, Home, Appearance and About pages, the base components, the palette with its colour fallbacks, ASCII symbols, `settings.toml`, English and French (always there) |
| `gallery` | the Components page, which shows the nine base components live |
<!-- @bodyshell:if agents -->
| `agents` | the Agent page: a conversation with an AI agent, its eleven components, its events and a demo |
<!-- @bodyshell:end -->

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

It needs Rust stable 1.88 or newer (Ratatui 0.30 requires it; `rustup update stable` brings it). Nothing else: no C
compiler beyond what Rust uses, no system library.

```bash
cargo run                 # runs the app in this terminal (q quits)
cargo test                # rendering on Ratatui's TestBackend, keys, settings, palette, translations
cargo build --release     # makes target/release/bodyshell, which runs on its own
```

It runs in any terminal of Windows, Linux and macOS that crossterm supports: Windows Terminal, the Windows console,
GNOME Terminal, Konsole, iTerm2, WezTerm, Alacritty, kitty… It was built and tested on Windows 11 with Rust 1.100, and
CI builds and tests it on Windows, Linux and macOS; the interface is tested by drawing it on Ratatui's `TestBackend`,
not by eye in every terminal.

Environment variables that change it:

| Variable | Effect |
|---|---|
| `BODYSHELL_CONFIG_DIR` | Keeps the settings in this folder (to try things without touching yours) |
| `BODYSHELL_ASCII=1` | Draws with ASCII symbols, whatever the setting |
| `NO_COLOR` (any value) | No colour at all; emphasis uses bold, underline and reverse video |
| `COLORTERM=truecolor` or `24bit`, or `WT_SESSION` | Truecolor (`WT_SESSION` is Windows Terminal's, which sets neither `COLORTERM` nor `TERM`); otherwise 256 colours when `TERM` holds `256`, else the terminal's 16 colours |
| `LC_ALL`, `LC_MESSAGES`, `LANG` | The language when it is set to "System" (French when it starts with `fr`, else English); a locale that is not UTF-8 also asks for ASCII |
| `COLORFGBG` | Tells the "System" theme whether the terminal's background is light, where the terminal sets it |

## Keys

The keyboard does everything; the mouse is a bonus. The status bar always shows the keys that work where the focus is,
and `?` opens them all.

| Key | Action |
| --- | --- |
| ↑ ↓, or k j | move in a list or between settings |
| ← → | change the value of a setting |
| Enter, Space | open the page, press the button, tick the box |
| Tab, Shift+Tab | move the focus between the pane and the content, then between the controls of the page |
| 1 … 9 | open the page with this number in the pane |
| Ctrl+B | fold or unfold the navigation pane |
| Ctrl+P | search actions for the current focus, page and app. ↑ ↓ select, Enter runs, Esc closes; when the chosen action can no longer run, the list stays open and says "Target changed" |
| Esc | close the dialog or the help; otherwise go back to the pane |
| ? | the help: every key, in a dialog |
| q, Ctrl+C | quit (q only when no field has the focus) |
| Page Up, Page Down | scroll the page |

A click opens a page or presses a control, and the wheel scrolls the content, where the terminal reports the mouse.

## What the template holds

| Part | Where |
|---|---|
| Entry point: the terminal taken, the event loop, the terminal given back | `src/main.rs` |
| Raw mode, alternate screen, mouse, the panic hook that gives the terminal back; what the terminal can show | `src/terminal.rs` |
| The shell: header, navigation pane, content area, status bar, help, dialogs, toasts; keys, mouse, time, size | `src/app.rs` |
| Pages, and `Doc`, the column of items a page lays out (drawn off screen, so every page scrolls) | `src/pages/mod.rs` |
| Home page | `src/pages/home.rs` |
| Appearance page (settings applied at once) | `src/pages/appearance.rs` |
| About page | `src/pages/about.rs` |
| Base components, one per file | `src/components/` |
| Palette, colour fallbacks and styles | `src/theme.rs` |
| Unicode and ASCII drawing characters | `src/symbols.rs` |
| Settings and their file (`settings.toml`) | `src/settings.rs` |
| English and French | `src/i18n.rs`, `locales/fr.toml` |
| Text width, wrapping and cutting | `src/text.rs` |

<!-- @bodyshell:if gallery -->
The component gallery is in `src/pages/components.rs`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if agents -->
The Agent page is in `src/pages/agent.rs`; its components, its events and the demo are in `src/agent/`.
<!-- @bodyshell:end -->

The shell fits in 80 × 24 (the pane 20 columns wide, 26 at 120 columns) and stays usable down to 60 × 20; below that
it shows only "The terminal is too small (60 × 20 at least)" until there is room again. The pane folds by itself below
70 columns and comes back when the terminal widens, unless you folded it with Ctrl+B. Leaving gives the terminal back
as it was (main screen, cursor, line mode, colours), on `q`, on Ctrl+C and after a panic.

## Stack

| Part | Version | Role |
|---|---|---|
| Rust | edition 2024, 1.88 or newer | Language |
| Ratatui | 0.30 (0.30.2 in `Cargo.lock`), without its default features: `crossterm`, `layout-cache` | Layout, widgets (block, paragraph, list, table, tabs, scroll bar), rendering, `TestBackend` |
| crossterm | 0.29, through `ratatui::crossterm` | Raw mode, alternate screen, keys, mouse, resizing, on Windows, Linux and macOS |
| toml | 1 | `settings.toml` and the French catalogue |
| dirs | 7 | The user's configuration folder |
| sys-locale | 0.3, Windows only | The user's language, which Windows does not put in `LANG` |

## Theme

`docs/tokens.md` lists the nine colours of the light and dark themes with their line in `src/theme.rs` and the texts
that must stay readable on them; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those
pairs after a change. A test of `src/theme.rs` checks them too (4.5:1 at least).

| Token | Role | Light | 256 | Dark | 256 | 16 colours |
| --- | --- | --- | --- | --- | --- | --- |
| `background` | the app's background | `#f4f5f7` | 255 | `#1c1f25` | 234 | the terminal's own |
| `surface` | cards, dialogs, the selected row of an inactive list | `#ffffff` | 231 | `#252930` | 235 | the terminal's own |
| `text` | text | `#1f2329` | 235 | `#d5d7db` | 188 | the terminal's own |
| `text_muted` | hints, the status bar, inactive tabs | `#5b636e` | 241 | `#9aa1ab` | 247 | bright black |
| `accent` | the current page, focus, selection, links | `#2f6a85` | 24 | `#79b4cf` | 110 | cyan |
| `success` | done, valid | `#1d7350` | 23 | `#5fc49a` | 78 | green |
| `warning` | needs a look | `#8a5a00` | 94 | `#e2b552` | 179 | yellow |
| `danger` | errors, deleting | `#b02e26` | 124 | `#ee8077` | 210 | red |
| `border` | borders and rules | `#c9cdd4` | 252 | `#3b4049` | 238 | bright black |

The selected row of the focused list is `background` on `accent`. In 16 colours the app keeps the terminal's own
background and text, so that they always contrast, and the selected row is in reverse video; with `NO_COLOR` every
colour is off and emphasis uses bold, underline and reverse video.

`Palette::light` and `Palette::dark` hold the truecolor values, `Palette::light_256` and `Palette::dark_256` the
256-colour ones, `Palette::ansi16` the 16-colour one. Draw with the styles of `Theme` (`t.text()`, `t.muted()`,
`t.accent()`, `t.selected(focused)`, `t.border(focused)`, `t.focus()`…), never with a colour written in a page, so that
every fallback keeps working.

## Appearance settings

All of them are in the **Appearance** page, apply at once and are saved in `settings.toml` (`%APPDATA%\bodyshell` on
Windows, `$XDG_CONFIG_HOME/bodyshell` or `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on
macOS; `BODYSHELL_CONFIG_DIR` points it at another folder).

| Setting | Key | Values | Default |
|---|---|---|---|
| Theme | `theme` | `system` (the terminal's background where `COLORFGBG` tells it, else dark), `dark`, `light` | `system` |
| Language | `language` | `system` (`LC_ALL`, `LC_MESSAGES`, `LANG`, the user's language on Windows), `en`, `fr` | `system` |
| Symbols | `symbols` | `unicode`, `ascii` | `unicode` |
| Navigation pane unfolded | `pane` | `true`, `false` (Ctrl+B) | `true` |

Good to know:

- A missing or unreadable file gives the defaults, and a value the app does not know is replaced by its default. The
  file is written beside itself first and then moved over, so that a crash never leaves half a file.
- The colour depth is not a setting: the Appearance page shows the one the terminal gives and where it comes from.
- "Restore the defaults" asks first, then sets the theme and the symbols back; the language and the pane stay as they
  are.
- `BODYSHELL_ASCII=1` or a locale that is not UTF-8 draws in ASCII whatever the setting; the page then says why.

## Translations

The interface is in English and in French. The language follows the system by default (English when it is not French)
and is chosen in **Appearance > Language**.

Every text is written in English in the code and goes through `tr("…")`, or through `tr_with("… {name} …", &[…])`
when it holds values. A text kept in a `const` is marked with `tr_key("…")` and translated with `tr` where it is
shown. `locales/fr.toml` gives the French of each text, keyed by the English one.

To add a text: write it in English through `tr`, then add its line to `locales/fr.toml`. Two tests keep both in
step: one lists the texts of the code that have no French, the other the lines of the catalogue the code no longer
uses (and the values that differ between a text and its French). To add a language, see the head of `src/i18n.rs`.

## Components

Each component of `src/components/` keeps its own state, takes the keys that concern it through `handle` (which says
whether it used the key) and draws itself with the theme and whether it has the focus; the page that holds it gives it
its texts, already translated. Each one has its rendering test.
<!-- @bodyshell:if gallery -->
The **Components** page shows the nine base components live.
<!-- @bodyshell:end -->

| Component | File | Keys |
|---|---|---|
| Selectable list | `list.rs` (`SelectList`) | ↑ ↓ k j, Home, End |
| Table | `table.rs` (`DataTable`) | ↑ ↓ k j, Home, End |
| Text field | `text_field.rs` (`TextField`) | letters, ← →, Home, End, Backspace, Delete |
| Checkbox | `checkbox.rs` (`Checkbox`) | Enter, Space |
| Tabs | `tabs.rs` (`TabBar`) | ← → h l |
| Dialog with a confirmation | `dialog.rs` (`Dialog`) | ← → Tab, Enter, Esc |
| Progress bar | `progress.rs` (`Progress`) | ← →, Enter fills it over time |
| Spinner | `spinner.rs` (`Spinner`) | Enter, Space |
| Notification (a toast that goes away by itself) | `toast.rs` (`Toast`) | none: it leaves after three seconds |
| Button, radio buttons, dropdown list (the Appearance page) | `button.rs`, `radio.rs`, `select.rs` | Enter; ← →; Enter, ↑ ↓, Esc |

A component that takes ↑ ↓ (a list, a table, an open dropdown) keeps them; elsewhere ↑ ↓ move between the controls
of the page. A text field takes every printable key, `q` and `?` included, until Tab or Esc leaves it.

### Components one by one

Each component is also an item of the template's registry, by its name: `list`, `table`, `text-field`, `checkbox`,
`tabs`, `dialog`, `progress-bar`, `spinner`, `toast`, `button`, `radio-group` and `select`, and the Agent page's
`conversation`, `message`, `composer`, `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff`
and `code-block`, with `agent-model` (the conversation's data, which they share) and `agent-demo` (the demo). The base
components come with every project. In a project without the Agent page, `npx create-bodyshell add conversation
composer` brings those components, the ones they need and their French texts, without the page. Another Ratatui 0.30
project takes them too (`npx create-bodyshell add list --stack ratatui`): see [Installing a ratatui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-ratatui-component).

<!-- @bodyshell:if agents -->
## Agent page

The **Agent** page, second in the pane, is where a person talks with an AI agent and follows what it does. The
conversation takes the room on top and scrolls; the composer is pinned to the bottom, with a status line under it:
the model's name, how full its context is, and what the agent is doing (`ready`, `thinking…`, `writing…`,
`running a tool…`, `waiting for approval`, `stopped`, `error`). No component calls a model: the page keeps the
conversation as plain data and changes it as events arrive. A demo sends those events from a script, so the page is
alive at once; send any message to play it.

While the demo answers, Ctrl+P offers **Simulate failure**: the demo stops and the turn ends with the error "Test
runner offline". After an error, or after Esc stopped the answer, **Resume run** plays the interrupted exchange again
without another message, and the draft stays as it is. Both work only with the demo: for another source,
`Source::demo_action` does nothing.

| Component | File in `src/agent/` | What it shows |
|---|---|---|
| Conversation | `conversation.rs` | the turns, scrolling: it follows the latest line, lets go when you scroll up (a `↓ new` mark then says something arrived) and follows again with End |
| Message | `message.rs` | one turn: `You` or `Assistant`, then its blocks in the order they came |
| Streaming text | `streaming.rs` | text that arrives in pieces, with a `▍` mark at its end; the code between two `` ``` `` fences is a code block |
| Reasoning | `reasoning.rs` | `Thinking… 3 s`, then folded as `▸ Thought for 4 s`; unfolded, its text |
| Tool call | `tool_call.rs` | state mark, tool, summary and duration on one line; unfolded, its arguments and its result (twelve lines at most) |
| Approval | `approval.rs` | the card that asks before a tool runs: the tool, what it touches, the risk, Allow once, Always allow, Deny |
| Plan | `plan.rs` | the task list with its count, `Plan 1/3`, each task with its mark |
| Diff | `diff.rs` | a change to a file: its path, `+2 -1`, numbered lines with `+` and `-` |
| Code block | `code_block.rs` | code with the name of its language and line numbers |
| Composer | `composer.rs` | the field after its prompt `>`, one row growing to five |
| Status line | `status_line.rs` | the model, the context used over its limit (warning from 80 %, danger from 95 %), the agent's state |

The marks of a task or a tool call: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in
ASCII). Lines that cannot wrap (a tool's summary, a line of code or of a diff) are cut with an ellipsis; nothing
scrolls sideways.

### Keys of the Agent page

| Where | Key | Action |
| --- | --- | --- |
| Composer | Enter | send the message |
| | Ctrl+J, or Alt+Enter where the terminal reports it | add a line |
| | ↑ in an empty composer | bring back the last message sent |
| | Esc | stop the answer in progress; with none, go back to the pane |
| | Tab | go to the conversation |
| Conversation | ↑ ↓, or k j | move between the blocks that fold (reasoning, tool calls) |
| | Enter, Space | fold or unfold the block |
| | Page Up, Page Down | scroll (from the composer too) |
| | End | go to the latest line and follow it again |
| | Tab | go back to the composer |
| Approval | ← → then Enter | choose and answer |
| | y, a, n | allow once, always allow, deny |
| | Esc | stop the answer: the call is cancelled |

While a message is written, letters, digits, `q` and `?` go into the composer; from the conversation or the pane they
are the shell's keys. While the agent answers, the composer takes no text (`?` still opens the help). An approval takes
the focus when it comes and gives it back to the composer once answered. Always allow holds until the app closes; it is
not saved in `settings.toml`. A click folds a block, answers an approval or focuses the composer; the wheel scrolls.

### Events

`src/agent/events.rs` holds the conversation as plain data and `Conversation::apply`, the pure function that applies
an event to it: the tests feed it events and look at the result, with no clock and no terminal.

| Event | What changes |
| --- | --- |
| `Message { who, text }` | a turn starts |
| `Reasoning(text)`, `ReasoningEnd` | the reasoning grows; then it folds, with how long it took |
| `Text(piece)` | the answer grows |
| `Plan(tasks)` | the plan is replaced |
| `ToolStart { id, name, summary, args }` | a tool call appears, running |
| `Approval { id, tool, touches, risk }` | the agent waits for an answer |
| `ToolEnd { id, state, output, duration }` | the call takes its final state; its output is text, a diff or code |
| `Usage { used, limit }` | the context meter moves |
| `Done`, `Stopped`, `Error(message)` | the turn ends and the composer takes text again |

### Plugging a real agent in

The demo (`src/agent/demo.rs`) is a script: a list of events with the time to wait before each. The first message plays
a sample exchange; the next ones play a shorter exchange that calls the same tool, which shows what Always allow does.
Answering the approval lets the script go on, Deny cancels the call and closes the turn, Esc stops it.

To use a real agent, write a type that implements `Source` (`src/agent/mod.rs`):

```rust
impl Source for MyAgent {
    fn send(&mut self, text: &str, at: Duration) { /* start answering, on a thread */ }
    fn poll(&mut self, at: Duration) -> Vec<(Duration, Event)> { /* the events received since the last call */ }
    fn answer(&mut self, id: &str, answer: Answer, at: Duration) { /* pass the person's answer on */ }
    fn stop(&mut self) { /* cancel the answer in progress */ }
    fn busy(&self) -> bool { /* whether an answer is in progress */ }
}
```

then give it to the page in `App::new` (`src/app.rs`):
`pages::agent::AgentPage::with_source(Box::new(MyAgent::new()), "my-model", 200_000, now)`. The page calls `poll` at
each tick of the event loop, so a source that waits on the network does it on its own thread and hands the events over
through a channel. Once the demo is gone, change the composer's placeholder (`Write a message; the demo plays a sample
exchange`, in `src/pages/agent.rs` and `locales/fr.toml`). The template holds no network code and no key.

The sample exchange (its messages, file names and code) is data in `src/agent/demo.rs`, in English only; every label of
the components is in `locales/fr.toml`. Not in the page: rendering Markdown, colouring code, keeping conversations on
disk, slash commands, attachments.

Where the page differs from the shared description of the Agent page:

- The approval of the sample exchange says `+1 -1`, as the diff it asks for does (the drawing at 80 × 24 says `+2 -2`).
- `ToolStart` also carries the call's arguments in full (`args`), which the unfolded call shows above its result.
- While the agent answers, the composer swallows letters and digits (so that `q` cannot quit by surprise) and shows
  nothing; it says `Waiting for your answer…` while an approval waits. `?` still opens the help.
- Inside a tool call, a diff's counts are on the call's line, not again above the diff.
<!-- @bodyshell:end -->

## Adding a page

1. In `src/app.rs`, add a variant to `Page`, its title in `Page::title`, and its place in `Page::ALL` (the order of the
   pane and of the number keys).
2. Create `src/pages/my_page.rs` with a function `doc(app, t, width) -> Doc` that lays the page out (`doc.title`,
   `doc.para`, `setting`, or `doc.push` with a drawing closure), and declare it in `src/pages/mod.rs`.
3. Add its lines to `doc`, `controls`, `on_key` and `on_click` in `src/pages/mod.rs`. A page with controls lists them
   in a `CONTROLS` constant (their kinds, in Tab order), handles their keys in `on_key` and their clicks in `on_click`.
4. Add the French of the page's texts to `locales/fr.toml`, and a rendering test that draws it at 80 × 24.

For a saved setting, add a field to `Settings` (`src/settings.rs`, with its key in `from_toml` and `to_toml`) and
change it with `app.change(|s| …)`, which applies and saves it.

## Renaming the app

| What | Where |
|---|---|
| Name of the package and of the executable | `Cargo.toml`: `name`, `[[bin]] name`, `description` |
| Name shown (and the header's mark, its first letter) | `src/main.rs`: `APP_NAME` |
| Settings folder | `src/settings.rs`: `APP_DIR`, and the `BODYSHELL_CONFIG_DIR` variable (`CONFIG_DIR_VAR`) |
| Variable that asks for ASCII | `src/terminal.rs`: `ASCII_VAR` (`BODYSHELL_ASCII`) |
| Version | `Cargo.toml`: `version` (shown in the About page) |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell` (whatever the case) in the project finds all these places. A terminal app has no icon.

## Differences from the shared shell

The shell is the one every terminal template of create-bodyshell follows. Where Ratatui and crossterm make it
differ:

- "System" theme: crossterm cannot ask the terminal for its background colour, so the app reads `COLORFGBG` where the
  terminal sets it (Konsole, rxvt, some others) and takes the dark theme otherwise.
- Radio buttons are two columns apart below 90 columns of content (three on a wider screen), so that the theme's
  choices fit beside their label in French at 80 × 24.
- The dropdown list of the Appearance page opens under its box and pushes the page down, instead of floating over it.
- The text field draws its cursor as a cell in reverse video: the page is drawn off screen, so the terminal's own
  cursor is not used.

## Third-party licences

The template is under the MIT licence (`LICENSE`). The crates it uses keep their licence: Ratatui and crossterm (MIT),
toml, dirs and sys-locale (MIT or Apache-2.0), option-ext through dirs (MPL-2.0). The details and the licence texts
are in `THIRD_PARTY_NOTICES.md`, to ship with what you distribute.
