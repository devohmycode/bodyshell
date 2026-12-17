# Bodyshell, a C++ FTXUI terminal template

A terminal application template ready to use, in **C++20** on **FTXUI**, built with **CMake**: a header, a navigation
pane that folds, a status bar that names the keys, light and dark themes that fall back to 256 colours, 16 colours or
none, ASCII symbols for terminals without Unicode, settings kept between launches, English and French. It follows the
shell that every terminal template of create-bodyshell shares, so a person who knows one finds their way in the others.
<!-- @bodyshell:if agents -->

Its **Agent** page holds a conversation with an AI agent: streaming answers, reasoning, tool calls that ask before they
run, a plan, diffs and code, and a composer, on a demo that you replace with your own agent ([Agent page](#agent-page)).
<!-- @bodyshell:end -->

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack ftxui --profile full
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
| `gallery` | the Components page, which shows the nine base components live, and its tests |
<!-- @bodyshell:if agents -->
| `agents` | the Agent page: a conversation with an AI agent, its eleven components, its events, a demo and their tests |
<!-- @bodyshell:end -->

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

It needs CMake 3.25 or newer, a C++20 compiler (Visual Studio 2022, GCC 13 or Clang 17, or newer) and the network at
the first configure, which downloads FTXUI and doctest (`FetchContent`, each pinned by version and SHA-256). Nothing
else: no package manager, no system library.

```bash
cmake -S . -B build                                  # configures; the first time, downloads FTXUI and doctest
cmake --build build --config Release --parallel 4    # builds build/bodyshell and the tests
ctest --test-dir build -C Release                    # rendering on FTXUI's screen in memory, keys, settings, palette, translations
./build/bodyshell                                    # runs the app in this terminal (q quits)
```

On Windows, CMake picks the Visual Studio generator and finds MSVC by itself; with Ninja, run the commands from the
Developer PowerShell for VS 2022. Whatever the generator, the app lands in `build/` (`build/bodyshell.exe` on
Windows). Ninja and Makefiles build in Release unless `-DCMAKE_BUILD_TYPE` says otherwise.

Warnings are errors in the app's own code (`/W4` with MSVC, `-Wall -Wextra -Wpedantic` with GCC and Clang); FTXUI and
doctest keep their own flags. `cmake --compile-no-warning-as-error -S . -B build` lets warnings pass while you work.
Leave out the tests with `-DBODYSHELL_BUILD_TESTS=OFF`. With Ninja and Makefiles, CMake also writes
`build/compile_commands.json` for clangd.

It runs in the terminals of Windows, Linux and macOS that FTXUI supports: Windows Terminal, the Windows console, GNOME
Terminal, Konsole, iTerm2, WezTerm, Alacritty, kitty… It was built and tested on Windows 11 with MSVC 19.44 (Visual
Studio 2022 Build Tools) and CMake 3.31, and its tests pass in CI with GCC and Clang on Linux and with Apple Clang on
macOS. The interface is tested by drawing it on FTXUI's `Screen` in memory, not by eye in every terminal.

Environment variables that change it:

| Variable | Effect |
|---|---|
| `BODYSHELL_CONFIG_DIR` | Keeps the settings in this folder (to try things without touching yours) |
| `BODYSHELL_ASCII=1` | Draws with ASCII symbols, whatever the setting |
| `NO_COLOR` (any value) | No colour at all; emphasis uses bold, underline and reverse video |
| `COLORTERM=truecolor` or `24bit`, or `WT_SESSION` | Truecolor (`WT_SESSION` is Windows Terminal's, which sets neither `COLORTERM` nor `TERM`); otherwise 256 colours when `TERM` holds `256`, else the terminal's 16 colours |
| `LC_ALL`, `LC_MESSAGES`, `LANG` | The language when it is set to "System" (French when it starts with `fr`, else English; the user's language on Windows when none is set); a locale that is not UTF-8 also asks for ASCII |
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
| Ctrl+P | search actions for the current focus. Up and Down select, Enter runs the action and Esc returns to the previous control |
| Esc | close the dialog or the help; otherwise go back to the pane |
| ? | the help: every key, in a dialog |
| q, Ctrl+C | quit (q only when no field has the focus) |
| Page Up, Page Down | scroll the page |

A click opens a page or presses a control, and the wheel scrolls the content, where the terminal reports the mouse.
<!-- @bodyshell:if agents -->

The Agent page has keys of its own; [Agent page](#agent-page) lists them.
<!-- @bodyshell:end -->

## What the template holds

| Part | Where |
|---|---|
| Entry point: the settings read, the terminal taken, FTXUI's loop, the terminal given back | `src/main.cpp` |
| What the terminal can show (colour depth, UTF-8, language, background) and giving it back after an error | `src/terminal.hpp`, `src/terminal.cpp` |
| The environment, behind a function the tests replace | `src/env.hpp`, `src/env.cpp` |
| The shell: header, navigation pane, content area, status bar, help, dialogs, toasts; keys, mouse, time, size | `src/shell.hpp`, `src/shell.cpp` |
| Pages, `Doc` (the column of items a page lays out, so that every page scrolls) and the layout of a setting | `src/pages/page.hpp`, `src/pages/page.cpp` |
| Home, Appearance and About pages (settings applied at once) | `src/pages/home.cpp`, `src/pages/appearance.cpp`, `src/pages/about.cpp` |
| Base components, one per file | `src/components/` |
| Elements FTXUI lacks: boxes in the theme's characters, the scrolling area and its scroll bar | `src/elements.hpp`, `src/elements.cpp` |
| Palette (`light.json`, `dark.json`), colour fallbacks and styles; Unicode and ASCII drawing characters | `src/theme/` |
| Settings and their file (`settings.toml`) | `src/settings.hpp`, `src/settings.cpp` |
| English and French | `src/i18n/` (`en.hpp`, `fr.hpp`) |
| Text width, wrapping and cutting | `src/text.hpp`, `src/text.cpp` |
| The app's name and version | `src/app_info.hpp`, `project()` in `CMakeLists.txt` |
| The build: FTXUI and doctest pinned, warnings as errors, the palette's JSON turned into a header | `CMakeLists.txt`, `cmake/Palette.cmake` |
| The sources of the components and of what they stand on (theme, text, elements, translations), one block per component, which `use_components()` builds into `app_core` | `cmake/Components.cmake` |
| Tests: one doctest file per suite, each suite a CTest test | `tests/` |

<!-- @bodyshell:if agents -->
The Agent page is in `src/pages/agent.hpp` and `src/pages/agent.cpp`; its components, its events and the demo are in
`src/agent/`, its tests in `tests/agent_events_test.cpp`, `tests/agent_components_test.cpp` and
`tests/agent_page_test.cpp` ([Agent page](#agent-page)).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
The component gallery is in `src/pages/components.cpp`, its tests in `tests/gallery_test.cpp`.
<!-- @bodyshell:end -->

The shell fits in 80 × 24 (the pane 20 columns wide, 26 at 120 columns) and stays usable down to 60 × 20; below that
it shows only "The terminal is too small (60 × 20 at least)" until there is room again. The pane folds by itself below
70 columns and comes back when the terminal widens, unless you folded it with Ctrl+B. Leaving gives the terminal back
as it was (main screen, cursor, line mode, colours, the Windows console's code pages), on `q`, on Ctrl+C and after an
exception nothing caught.

The tests never look at a real terminal: `test::App` (`tests/support.hpp`) draws the shell on an FTXUI `Screen` in
memory, returns its rows as text, gives it keys and clicks one by one and moves a clock by hand. CTest runs each suite
as a test of its own (`ctest --test-dir build -C Release -R shell` runs one); the test executable, `app_tests`, runs
them all.

## Stack

| Part | Version | Role |
|---|---|---|
| C++ | C++20, no compiler extension | Language |
| CMake | 3.25 or newer | Build, `FetchContent`, CTest |
| FTXUI | 7.0.3 | Screen, layout elements, components (button, checkbox, menu, input), event loop, keys, mouse, resizing, on Windows, Linux and macOS |
| doctest | 2.5.3, tests only | Test framework in one header |

## Theme

`docs/tokens.md` lists the nine colours of the light and dark themes with their place in `src/theme/light.json` and
`src/theme/dark.json` and the texts that must stay readable on them; `tokens.json` holds the same for tools, and
`npx create-bodyshell verify` checks those pairs after a change. A test of the palette checks them too (4.5:1 at
least).

| Token | Role | Light | 256 | Dark | 256 | 16 colours |
| --- | --- | --- | --- | --- | --- | --- |
| `background` | the app's background | `#f4f5f7` | 255 | `#1c1f25` | 234 | the terminal's own |
| `surface` | cards, dialogs, the selected row of an inactive list | `#ffffff` | 231 | `#252930` | 235 | the terminal's own |
| `text` | text | `#1f2329` | 235 | `#d5d7db` | 188 | the terminal's own |
| `text-muted` | hints, the status bar, inactive tabs | `#5b636e` | 241 | `#9aa1ab` | 247 | bright black |
| `accent` | the current page, focus, selection, links | `#2f6a85` | 24 | `#79b4cf` | 110 | cyan |
| `success` | done, valid | `#1d7350` | 23 | `#5fc49a` | 78 | green |
| `warning` | needs a look | `#8a5a00` | 94 | `#e2b552` | 179 | yellow |
| `danger` | errors, deleting | `#b02e26` | 124 | `#ee8077` | 210 | red |
| `border` | borders and rules | `#c9cdd4` | 252 | `#3b4049` | 238 | bright black |

The selected row of the focused list is `background` on `accent`. In 16 colours the app keeps the terminal's own
background and text, so that they always contrast, and the selected row is in reverse video; with `NO_COLOR` every
colour is off and emphasis uses bold, underline and reverse video.

Each theme file gives a colour in truecolor under `colors` and its nearest of the 256 colours under `ansi256`. At
configure time `cmake/Palette.cmake` turns both files into `build/generated/palette_data.hpp` (CMake configures again
when one of them changes); the 16-colour palette is in `src/theme/theme.cpp`. Draw with the styles of `Theme`
(`t.text()`, `t.muted()`, `t.accent()`, `t.selected(focused)`, `t.border(focused)`, `t.focus()`…), never with a colour
written in a page, so that every fallback keeps working.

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
- The file is read by a small reader in `src/settings.cpp`, not a TOML library: top-level `key = value` lines with a
  string or a boolean, and comments. For tables, arrays or numbers, bring in a library such as toml++.
- The colour depth is not a setting: the Appearance page shows the one the terminal gives and where it comes from.
- "Restore the defaults" asks first, then sets the theme and the symbols back; the language and the pane stay as they
  are.
- `BODYSHELL_ASCII=1` or a locale that is not UTF-8 draws in ASCII whatever the setting; the page then says why.

## Translations

The interface is in English and in French. The language follows the system by default (English when it is not French)
and is chosen in **Appearance > Language**.

Every text has a key and its words in each catalogue: `src/i18n/en.hpp` (English, the reference) and
`src/i18n/fr.hpp` (French). The code names a text by its key, written as a literal: `tr("page.home")` in a page, or
`tr("home.welcome", {{"app", name}})` for a text with values, each `{name}` given beside it. A key is checked when
the code compiles: one that `en.hpp` does not hold stops the build at the line that names it.

To add a text: add its key and English to `en.hpp`, its French to `fr.hpp`, then use it through `tr`. The i18n tests
keep the catalogues in step: they list the keys one catalogue lacks, the values that differ between languages and the
texts nothing uses any more. A text French lacks shows in English. To add a language, see the head of
`src/i18n/i18n.hpp`.

## Components

Each component of `src/components/` is an FTXUI component (`ftxui::ComponentBase`): it keeps its own state, takes the
keys that concern it in `OnEvent` (which says whether it used the key) and draws itself in `OnRender` with the theme
and whether it has the focus; the page that holds it gives it its texts, already translated. Where FTXUI has the
component (button, checkbox, menu, input), the template's one wraps it and draws it in the theme. Each one has its
rendering test in `tests/components_test.cpp`.
<!-- @bodyshell:if gallery -->
The **Components** page shows the nine base components live.
<!-- @bodyshell:end -->

| Component | File | Keys |
|---|---|---|
| Selectable list | `list.cpp` (`SelectList`, on FTXUI's `Menu`) | ↑ ↓ k j, Home, End, Page Up, Page Down |
| Table | `table.cpp` (`DataTable`, drawn with FTXUI's `Table`) | ↑ ↓ k j, Home, End |
| Text field | `text_field.cpp` (`TextField`, on FTXUI's `Input`) | letters, ← →, Home, End, Backspace, Delete, Enter |
| Checkbox | `checkbox.cpp` (`Checkbox`, on FTXUI's `Checkbox`) | Enter, Space |
| Tabs | `tabs.cpp` (`TabBar`, on FTXUI's `Menu`) | ← → h l |
| Dialog with a confirmation | `dialog.cpp` (`Dialog`) | ← → Tab, Enter, Esc |
| Progress bar | `progress.cpp` (`Progress`) | ← →, Enter fills it over time |
| Spinner | `spinner.cpp` (`Spinner`, FTXUI's `spinner` frames) | Enter, Space |
| Notification (a toast that goes away by itself) | `toast.cpp` (`Toast`) | none: it leaves after three seconds |
| Button, radio buttons, dropdown list (the Appearance page) | `button.cpp`, `radio.cpp` (`RadioRow`), `select.cpp` (`Select`) | Enter; ← →; Enter, ↑ ↓, Esc |

A component that takes ↑ ↓ (a list, a table, an open dropdown) keeps them; elsewhere ↑ ↓ move between the controls
of the page. A text field takes every printable key, `q` and `?` included, until Tab or Esc leaves it. The mouse going
by changes nothing: only the focus makes a control stand out.

### Components one by one

Each component is also an item of the template's registry, by its name: `list`, `table`, `text-field`, `checkbox`,
`tabs`, `dialog`, `progress-bar`, `spinner`, `toast`, `button`, `radio-group` and `select`, and the Agent page's
`conversation`, `message`, `composer`, `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff`
and `code-block`, with `agent-model` (the conversation's data, which they share) and `agent-demo` (the demo). The base
components come with every project. In a project without the Agent page, `npx create-bodyshell add conversation
composer` brings those components, the ones they need, their texts and their lines in `cmake/Components.cmake`,
without the page. Another CMake project that fetches FTXUI 7 takes them too (`npx create-bodyshell add list --stack
ftxui`): see [Installing an ftxui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-ftxui-component).
<!-- @bodyshell:if agents -->

## Agent page

The **Agent** page, second in the pane, is where a person talks with an AI agent and follows what it does. The
conversation takes the room on top and scrolls; the composer is pinned to the bottom, with a status line under it:
the model's name, how full its context is, and what the agent is doing (`ready`, `thinking…`, `writing…`,
`running a tool…`, `waiting for approval`, `stopped`, `error`). No component calls a model: the page keeps the
conversation as plain data and changes it as events arrive. A demo sends those events from a script, so the page is
alive at once; send any message to play it.

Ctrl+P shows actions for the composer, conversation or approval. A background update leaves the selected
action in place. If its target has changed, reopen the palette to see the new choices. A plan shows its
completed and total steps above the composer. During the demo you can simulate a test failure, then retry,
or stop a turn and resume it. Both commands replay that sample from the start, preserving the previous turn.
They are unavailable when a custom event source is connected.

Each component is a function of `src/agent/` that turns the state it is given into rows of text in the theme's styles
(`agent::Rows`, `src/agent/rows.hpp`); `agent::element` makes FTXUI elements of them, so a diff or a code block also
works alone: `agent::element(agent::diff::rows(diff, 0, true, ctx))`. The conversation scrolls those rows; the
composer is a field of its own. Each one has its rendering test in `tests/agent_components_test.cpp`, with Unicode and
with ASCII symbols.

| Component | File in `src/agent/` | What it shows |
|---|---|---|
| Conversation | `conversation.cpp` | the turns, scrolling: it follows the latest line, lets go when you scroll up (a `↓ new` mark then says something arrived) and follows again with End |
| Message | `message.cpp` | one turn: `You` or `Assistant`, then its blocks in the order they came |
| Streaming text | `streaming.cpp` | text that arrives in pieces, with a `▍` mark at its end; the code between two `` ``` `` fences is a code block |
| Reasoning | `reasoning.cpp` | `Thinking… 3 s`, then folded as `▸ Thought for 4 s`; unfolded, its text |
| Tool call | `tool_call.cpp` | state mark, tool, summary and duration on one line; unfolded, its arguments and its result (twelve lines at most) |
| Approval | `approval.cpp` | the card that asks before a tool runs: the tool, what it touches, the risk, Allow once, Always allow, Deny |
| Plan | `plan.cpp` | the task list with its count, `Plan 1/3`, each task with its mark |
| Diff | `diff.cpp` | a change to a file: its path, `+2 -1`, numbered lines with `+` and `-` |
| Code block | `code_block.cpp` | code with the name of its language and line numbers |
| Composer | `composer.cpp` (`Composer`) | the field after its prompt `>`, one row growing to five |
| Status line | `status_line.cpp` | the model, the context used over its limit (warning from 80 %, danger from 95 %), the agent's state |

The marks of a task or a tool call: waiting `○`, running `●`, done `✓`, failed `✗`, cancelled `–` (`o * + x -` in
ASCII), in `src/theme/symbols.hpp`. Lines that cannot wrap (a tool's summary, a line of code or of a diff) are cut with
an ellipsis; nothing scrolls sideways.

### Keys of the Agent page

| Where | Key | Action |
| --- | --- | --- |
| Composer | Enter | send the message |
| | Ctrl+O, or Alt+Enter where the terminal reports it | add a line |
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

The shell hands the page what it needs (`src/shell.cpp`): the whole content area to lay itself out in
(`AgentPage::draw`), its keys first while the focus is in the content, Tab and Esc included (`on_key`), the mouse
(`on_mouse`) and the status bar (`hints`).

### Events

`src/agent/events.hpp` holds the conversation as plain data and `Conversation::apply`, the pure function that applies
an event to it: the tests (`tests/agent_events_test.cpp`) feed it events and look at the result, with no clock and no
terminal. Each event is a struct of `agent::event`, and `agent::Event` is a `std::variant` of them.

| Event | What changes |
| --- | --- |
| `Message{who, text}` | a turn starts |
| `Reasoning{text}`, `ReasoningEnd{}` | the reasoning grows; then it folds, with how long it took |
| `Text{piece}` | the answer grows |
| `Plan{tasks}` | the plan is replaced |
| `ToolStart{id, name, summary, args}` | a tool call appears, running |
| `Approval{id, tool, touches, risk}` | the agent waits for an answer |
| `ToolEnd{id, state, output, duration}` | the call takes its final state; its output is text, a diff or code |
| `Usage{used, limit}` | the context meter moves |
| `Done{}`, `Stopped{}`, `Error{message}` | the turn ends and the composer takes text again |

### Plugging a real agent in

The demo (`src/agent/demo.cpp`) is a script: a list of events with the time to wait before each. The first message
plays a sample exchange; the next ones play a shorter exchange that calls the same tool, which shows what Always allow
does. Answering the approval lets the script go on, Deny cancels the call and closes the turn, Esc stops it. The page
plays it on its own clock, read from `Shell::clock`, which the tests move by hand (`test::App::advance`).

To use a real agent, write a class that derives from `agent::Source` (`src/agent/source.hpp`):

```cpp
class MyAgent : public app::agent::Source {
 public:
  void send(std::string_view text, Time at) override;            // start answering, on a thread
  std::vector<std::pair<Time, Event>> poll(Time at) override;    // the events received since the last call
  void answer(std::string_view id, Answer answer, Time at) override;  // pass the person's answer on
  void stop() override;                                          // cancel the answer in progress
  bool busy() const override;                                    // whether an answer is in progress
};
```

then give it to the page in `src/main.cpp`, once the shell is made:
`shell->agent().connect(std::make_unique<MyAgent>(), "my-model", 200'000);`. The page calls `poll` at each tick of
the event loop, which runs often while `busy()` says an answer is in progress; a source that waits on the network does
it on its own thread and hands the events over behind a mutex. Once the demo is gone, change the composer's
placeholder (`agent.placeholder` in `src/i18n/en.hpp` and `src/i18n/fr.hpp`). The template holds no network code and
no key.

The sample exchange (its messages, file names and code) is data in `src/agent/demo.cpp`, in English only; every label
of the components is in the catalogues, in English and French. Not in the page: rendering Markdown, colouring code,
keeping conversations on disk, slash commands, attachments.

Where the page differs from the shared description of the Agent page:

- Ctrl+J adds no line: FTXUI reads it as Enter (both reach it as a line feed), so Ctrl+O adds a line, as does
  Alt+Enter where the terminal reports it (Windows Terminal keeps Alt+Enter for full screen).
- `ToolStart` also carries the call's arguments in full (`args`), which the unfolded call shows above its result.
- While the agent answers, the composer swallows letters and digits (so that `q` cannot quit by surprise) and shows
  nothing; it says `Waiting for your answer…` while an approval waits. `?` still opens the help.
- Inside a tool call, a diff's counts are on the call's line, not again above the diff.
<!-- @bodyshell:end -->

## Adding a page

1. In `src/pages/page.hpp`, add a value to `PageId` and declare the function that makes the page, next to
   `about_page`.
2. Create `src/pages/my_page.cpp` with a class that derives from `Page`: `title()` returns the key of its name,
   `body(width)` lays it out as a `Doc` (`doc.add(layout::heading(…))`, `layout::paragraph`, `layout::setting`,
   `doc.blank()`), and its constructor registers its controls in Tab order with `add(ControlKind::…, component)`; a
   control's item goes in with its number, `doc.add(item, control)`, so that the page scrolls to it.
3. Add the file to `app_core` in `CMakeLists.txt` and its line to `Shell::Shell` in `src/shell.cpp` (the order of the
   pane and of the number keys).
4. Add the page's texts to `src/i18n/en.hpp` and `src/i18n/fr.hpp`, and a rendering test in `tests/pages_test.cpp`
   that draws it at 80 × 24 with `test::App`.

For a saved setting, add a field to `Settings` (`src/settings.hpp`, with its key in `from_toml` and `to_toml` of
`src/settings.cpp`) and change it with `shell_.change([](settings::Settings& s) { … })`, which applies and saves it.

## Renaming the app

| What | Where |
|---|---|
| Name of the project and of the executable | `CMakeLists.txt`: `project(bodyshell …)`, `add_executable(bodyshell …)` and the lines that name the target |
| Name shown (and the header's mark, its first letter) | `src/app_info.hpp`: `kAppName` |
| Settings folder | `src/settings.hpp`: `kAppDir`, and the `BODYSHELL_CONFIG_DIR` variable (`kConfigDirVar`) |
| Variable that asks for ASCII | `src/terminal.hpp`: `kAsciiVar` (`BODYSHELL_ASCII`) |
| Macros and options that carry the name | `BODYSHELL_VERSION`, `BODYSHELL_FTXUI_VERSION`, `BODYSHELL_BUILD_TESTS`, `BODYSHELL_SOURCE_DIR` in `CMakeLists.txt` and the code |
| Version | `CMakeLists.txt`: `project(… VERSION 0.1.0)` (shown in the About page) |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell` (whatever the case) in the project finds all these places. A terminal app has no icon.

## Differences from the shared shell

The shell is the one every terminal template of create-bodyshell follows. Where FTXUI makes it differ:

- "System" theme: FTXUI does not ask the terminal for its background colour, so the app reads `COLORFGBG` where the
  terminal sets it (Konsole, rxvt, some others) and takes the dark theme otherwise.
- Boxes are drawn by the template (`boxed` in `src/elements.cpp`), not with FTXUI's borders, which come in Unicode
  only: that is how the ASCII choice draws them with `+ - |`.
- Radio buttons are two columns apart below 90 columns of content (three on a wider screen), so that the theme's
  choices fit beside their label in French at 80 × 24.
- The dropdown list of the Appearance page opens under its box and pushes the page down, instead of floating over it.
- The text field shows the terminal's own cursor, which FTXUI places; it is hidden while the field is scrolled out of
  view.
- FTXUI sets the Windows console's code pages to UTF-8 and leaves them so: the app puts them back when it leaves.

## Third-party licences

The template is under the MIT licence (`LICENSE`). FTXUI (MIT) is linked into the app; doctest (MIT) is used by the
tests only. The details and the licence texts are in `THIRD_PARTY_NOTICES.md`; ship FTXUI's notice with what you
distribute.
