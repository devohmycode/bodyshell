# Bodyshell, a .NET Terminal.Gui terminal template

A terminal application template ready to use, in C# on **Terminal.Gui** and **.NET 10**: a header, a navigation pane
that folds, a status bar that names the keys, light and dark themes that fall back to the terminal's 16 colours or to
none, ASCII symbols for terminals without Unicode, settings kept between launches, English and French. It follows the
shell that every terminal template of create-bodyshell shares, so a person who knows one finds their way in the others.
<!-- @bodyshell:if agents -->

It also has an Agent page, second in the pane: a conversation with an AI agent and what it does (reasoning, plan,
tool calls and their approvals, diffs and code), with a composer pinned to the bottom. A demo plays a sample exchange
until you plug your own agent in ([Agent page](#agent-page)).
<!-- @bodyshell:end -->

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To start
another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack terminalgui --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core` |
| `agent` | `core`, `agents`: an AI agent app |
| `full` | every module: the Agent page and the component gallery |

| Module | What it brings |
| --- | --- |
| `core` | header, foldable navigation pane, status bar, help, Home, Appearance and About pages, the base components, the palette with its colour fallbacks, ASCII symbols, `settings.toml`, English and French, and their tests (always there) |
| `agents` | the Agent page, second in the pane: the conversation, the composer and its status line, eleven components, the events and the function that applies them, the demo that plays them, their texts and tests |
| `gallery` | the Components page, which shows the nine base components live, with its texts and its tests |

A module left out can be added later, from the project folder. The command regenerates the template with and without
the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add gallery
```

## Getting started

It needs the .NET 10 SDK, and nothing else: `dotnet restore` fetches Terminal.Gui and the other packages.

```bash
dotnet run --project src/Bodyshell    # runs the app in this terminal (q quits)
dotnet test                           # the tests: the interface drawn on a simulated terminal, keys, settings, texts
dotnet build -c Release               # makes src/Bodyshell/bin/Release/net10.0/bodyshell (bodyshell.exe on Windows)
```

The build stops on any compiler warning (`TreatWarningsAsErrors` in `Directory.Build.props`); a security advisory on a
package only warns. `Directory.Packages.props` sets System.Text.Json, which Terminal.Gui brings, to 11.0.1: the
11.0.0 that Terminal.Gui 2.6.0 asks for has two advisories (a denial of service). `dotnet test` runs on Microsoft.Testing.Platform, which `global.json` asks for: the .NET 10 SDK
needs that line to run xUnit v3. Started with no terminal at all (from a service, say), the app says that it needs
one and stops with the exit code 1.

Terminal.Gui runs in the terminals of Windows, Linux and macOS. The template was built and tested on Windows 11 with
the .NET SDK 10.0.404, and CI builds and tests it on Windows, Linux and macOS. Its interface is tested by drawing it
on Terminal.Gui's driver with no terminal behind it and reading the screen back, not by eye in every terminal.

Environment variables that change it:

| Variable | Effect |
|---|---|
| `BODYSHELL_CONFIG_DIR` | Keeps the settings in this folder (to try things without touching yours) |
| `BODYSHELL_ASCII=1` | Draws with ASCII symbols, whatever the setting |
| `NO_COLOR` (any value) | No colour at all; emphasis uses bold, underline and reverse video |
| `COLORTERM=truecolor` or `24bit`, or `WT_SESSION` | 24-bit colours (`WT_SESSION` is Windows Terminal's, which sets neither `COLORTERM` nor `TERM`); otherwise the terminal's 16 colours, also when `TERM` holds `256` (see [Theme](#theme)) |
| `LC_ALL`, `LC_MESSAGES`, `LANG` | The language when it is set to "System" (French when it starts with `fr`, else English); a locale that is not UTF-8 also asks for ASCII |
| `COLORFGBG` | Tells the "System" theme whether the terminal's background is light, where the terminal does not answer when asked |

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
| Ctrl+P | search actions for the current focus, page and app. ↑ ↓ select, Enter runs, Esc closes; an action that cannot run now is marked Unavailable |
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
| Entry point: the environment and the settings read, the terminal taken and given back | `src/Bodyshell/Program.cs` |
| The app's name, its settings folder, its variables | `src/Bodyshell/AppInfo.cs` |
| The shell: header, navigation pane, content area, status bar, help; keys, mouse, size, dialogs, notifications | `src/Bodyshell/Shell/` (`AppShell.cs` first) |
| Pages, and `Page`, the column of views a page lays out | `src/Bodyshell/Pages/` (`Page.cs` holds the list of pages) |
| Home, Appearance and About pages | `HomePage.cs`, `AppearancePage.cs`, `AboutPage.cs` |
| Base components, one per file | `src/Bodyshell/Components/` |
| Palette, colour fallbacks, attributes and schemes; Unicode and ASCII symbols | `src/Bodyshell/Theming/` |
| What the terminal can show: colour depth, Unicode, the system's language | `src/Bodyshell/Platform/TerminalEnv.cs` |
| Settings and their file (`settings.toml`) | `src/Bodyshell/Settings/` |
| English and French | `src/Bodyshell/Localization/I18n.cs`, `src/Bodyshell/Locales/` |
| Tests, and the simulated terminal they run on | `tests/Bodyshell.Tests/` (`TestTerminal.cs`, `ComponentHost.cs`) |

<!-- @bodyshell:if gallery -->
The component gallery is `src/Bodyshell/Pages/ComponentsPage.cs`; its texts are `src/Bodyshell/Locales/gallery.en.json`
and `gallery.fr.json`, its tests `tests/Bodyshell.Tests/GalleryTests.cs`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if agents -->
The Agent page is `src/Bodyshell/Pages/AgentPage.cs`; its components, events, demo and session are in
`src/Bodyshell/Agents/` ([Agent page](#agent-page)), its texts in `Locales/agents.en.json` and `agents.fr.json`, its
tests in `tests/Bodyshell.Tests/Agent*.cs`.
<!-- @bodyshell:end -->

The shell fits in 80 × 24 (the pane 20 columns wide, 26 at 120 columns) and stays usable down to 60 × 20; below that
it shows only "The terminal is too small (60 × 20 at least)" until there is room again. The pane folds by itself below
70 columns and comes back when the terminal widens, unless you folded it with Ctrl+B. Leaving gives the terminal back
as it was (main screen, cursor, line mode, colours), on `q`, on Ctrl+C and after an exception: `Program.Run` lets
Terminal.Gui go in a `finally`, whatever happens.

## Stack

| Part | Version | Role |
|---|---|---|
| .NET | 10 (C# 14) | Runtime and language |
| Terminal.Gui | 2.6.0 | Views, layout, focus, keys, mouse, drawing, on Windows, Linux and macOS |
| Tomlyn | 2.11.1 | Reads `settings.toml` |
| xUnit | xunit.v3 4.0.4, on Microsoft.Testing.Platform | The tests |

Versions are pinned in `Directory.Packages.props`; `global.json` asks for the .NET 10 SDK.

## Theme

`docs/tokens.md` lists the nine colours of the light and dark themes and the texts that must stay readable on them;
`tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a change. A test of
`tests/Bodyshell.Tests/ThemeTests.cs` checks them too (4.5:1 at least).

| Token | Role | Light | Dark | 16 colours |
| --- | --- | --- | --- | --- |
| `background` | the app's background | `#f4f5f7` | `#1c1f25` | the terminal's own |
| `surface` | cards, dialogs, notifications, the selected row of an inactive list | `#ffffff` | `#252930` | the terminal's own |
| `text` | text | `#1f2329` | `#d5d7db` | the terminal's own |
| `text-muted` | hints, the status bar, inactive tabs | `#5b636e` | `#9aa1ab` | bright black |
| `accent` | the current page, focus, selection, links | `#2f6a85` | `#79b4cf` | cyan |
| `success` | done, valid | `#1d7350` | `#5fc49a` | green |
| `warning` | needs a look | `#8a5a00` | `#e2b552` | yellow |
| `danger` | errors, deleting | `#b02e26` | `#ee8077` | red |
| `border` | borders and rules | `#c9cdd4` | `#3b4049` | bright black |

The selected row of the focused list is `background` on `accent`. In 16 colours the app keeps the terminal's own
background and text, so that they always contrast, and the selected row is in reverse video; with `NO_COLOR` every
colour is off and emphasis uses bold, underline and reverse video.

Terminal.Gui writes 24-bit colours or the terminal's 16 colours, and nothing between. So a terminal that only says it
has 256 colours (`TERM=xterm-256color` without `COLORTERM`, as over SSH) gets the 16 colours; the Appearance page says
so. If that terminal does draw 24-bit colours, set `COLORTERM=truecolor`.

The 24-bit values are in `src/Bodyshell/Theming/light.json` and `dark.json`, which `Palette` reads; the 16-colour set,
the same in both themes, is `Palette.Ansi16`. A `Theme` has two grounds: `theme.Page`, the app's background, and
`theme.Raised`, the surface of cards, dialogs and notifications. Draw with a ground's attributes (`theme.Page.Text`,
`.Muted`, `.Accent`, `.Selected(focused)`, `.Border(focused)`, `.Focus`…) or give a Terminal.Gui view a ground's
`Scheme`, never a colour written in a page, so that every fallback keeps working. `Box.Frame(view, ground, title)` gives
a view its border and its title as every box of the shell has them.

## Appearance settings

All of them are in the **Appearance** page, apply at once and are saved in `settings.toml` (`%APPDATA%\bodyshell` on
Windows, `$XDG_CONFIG_HOME/bodyshell` or `~/.config/bodyshell` on Linux, `~/Library/Application Support/bodyshell` on
macOS; `BODYSHELL_CONFIG_DIR` points it at another folder).

| Setting | Key | Values | Default |
|---|---|---|---|
| Theme | `theme` | `system` (the terminal's background: asked from the terminal, else what `COLORFGBG` says, else dark), `dark`, `light` | `system` |
| Language | `language` | `system` (`LC_ALL`, `LC_MESSAGES`, `LANG`, the user's language on Windows), `en`, `fr` | `system` |
| Symbols | `symbols` | `unicode`, `ascii` | `unicode` |
| Navigation pane unfolded | `pane` | `true`, `false` (Ctrl+B) | `true` |

Good to know:

- A missing or unreadable file gives the defaults, and a value the app does not know is replaced by its default. The
  file is written beside itself first and then moved over, so that a crash never leaves half a file. When it cannot be
  written, the setting still applies and a notification says so.
- The colour depth is not a setting: the Appearance page shows the one the terminal gives and where it comes from.
- "Restore the defaults" asks first, then sets the theme and the symbols back; the language and the pane stay as they
  are.
- `BODYSHELL_ASCII=1` or a locale that is not UTF-8 draws in ASCII whatever the setting; the page then says why.

## Translations

The interface is in English and in French. The language follows the system by default (English when it is not French)
and is chosen in **Appearance > Language**; texts change at once.

Every text has a key in the catalogues of `src/Bodyshell/Locales/`: `en.json` and `fr.json`, and one pair per module
(`gallery.en.json`, `gallery.fr.json`). The code asks for a text with `I18n.T("home.title")`, or with
`I18n.T("home.title", ("app", name))` when the text holds values (`"Welcome to {app}"`). The key is always written as
a literal in the call: the tests read the code to find it.

To add a text: write its key and its English in `en.json`, its French in `fr.json`, and ask for it with `I18n.T`.
`dotnet test` fails when a key is missing from a language, when the code asks for a key no catalogue has, when a
catalogue keeps a text the code no longer uses, or when a text and its translation do not hold the same values. To add
a language, see the head of `src/Bodyshell/Localization/I18n.cs`.

## Components

Each component of `src/Bodyshell/Components/` is a view: Terminal.Gui's own where it has one, in the template's theme,
or a small view of the template. It takes its keys itself and gives back the ones it does not use; the page that holds
it gives it its texts, already translated, and a function to call when its value changes. Each one has its rendering
test in `tests/Bodyshell.Tests/ComponentTests.cs`.
<!-- @bodyshell:if gallery -->
The **Components** page shows the nine base components live.
<!-- @bodyshell:end -->

| Component | File | Built on | Keys |
|---|---|---|---|
| Selectable list | `SelectList.cs` | Terminal.Gui's `ListView` | ↑ ↓ k j, Home, End; Enter or Space picks |
| Table | `DataTable.cs` | Terminal.Gui's `TableView` | ↑ ↓ k j, Home, End |
| Text field | `TextBox.cs` | Terminal.Gui's `TextField` | letters, ← →, Home, End, Backspace, Delete; Enter sends |
| Checkbox | `Tick.cs` | Terminal.Gui's `CheckBox` | Enter, Space |
| Tabs | `TabBar.cs` | Terminal.Gui's `Tabs` | ← → h l |
| Dialog with a confirmation | `Modal.cs` (`ConfirmDialog`) | Terminal.Gui's `Dialog` | ← → Tab, Enter, Esc |
| Progress bar | `Progress.cs` | Terminal.Gui's `ProgressBar` | ← →, Enter fills it over time |
| Spinner | `Spinner.cs` | the template's own | Enter, Space |
| Notification (a toast that goes away by itself) | `Toast.cs` | the template's own | none: it leaves after three seconds |
| Button, radio buttons, dropdown list (the Appearance page) | `AppButton.cs`, `Choice.cs`, `Select.cs` | Terminal.Gui's `Button`; the template's own | Enter, Space; ← →; Enter, ↑ ↓, Esc |
| Text, rule, card, a row of a settings page | `Paragraph.cs`, `Card.cs`, `SettingRow.cs` | the template's own | none |

A component that takes ↑ ↓ (a list, a table, an open dropdown) keeps them; elsewhere ↑ ↓ move between the controls of
the page. A text field takes every printable key, `q` and `?` included, until Tab or Esc leaves it.

A dialog opens over the app without a loop of its own (`Modal.Open`, which the shell calls for you: `Shell.Confirm`
asks a question, `Shell.Notify` shows a notification), so that the app's loop keeps turning under it and a test can
press its keys one by one.

### Components one by one

Each component is also an item of the template's registry, by its name: `list`, `table`, `text-field`, `checkbox`,
`tabs`, `dialog`, `progress-bar`, `spinner`, `toast`, `button`, `radio-group`, `select`, `card` and `setting-row`, and
the Agent page's `conversation`, `message`, `composer`, `status-line`, `approval`, `tool-call`, `plan`, `reasoning`,
`streaming`, `diff` and `code-block`, with `agent-model` (the conversation's data, which they share) and `agent-demo`
(the demo). The base components come with every project. In a project without the Agent page, `npx create-bodyshell
add conversation composer` brings those components, the ones they need and their texts in
`Locales/agents.en.json` and `agents.fr.json`, without the page. Another Terminal.Gui 2.6 project takes them too
(`npx create-bodyshell add list --stack terminalgui`, in the folder of its `.csproj`): see [Installing a terminalgui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-terminalgui-component).
<!-- @bodyshell:if agents -->

## Agent page

The Agent page comes second in the pane. The conversation takes the room on top and scrolls; the composer is pinned
to the bottom, under a rule, with a status line (the model's name, how full its context is, what the agent is doing).
No component calls a model: each draws the state it is given, and the page changes that state as events arrive.

While the demo answers, Ctrl+P offers **Simulate failure**: the demo stops and the turn ends with the error "Test
runner offline". After an error, or after Esc stopped the answer, **Resume run** plays the interrupted exchange again
without another message, and the draft stays as it is. Both are offered only when the source is the demo
(`DemoAgent`).

| Component | File (`src/Bodyshell/Agents/Components/`) | What it shows |
|---|---|---|
| Conversation | `Conversation.cs` | the turns; it follows the latest line while you are at the bottom, lets go when you scroll up (a `↓ new` mark then says something arrived), and End comes back |
| Message | `Message.cs` | one turn: who speaks (`You`, `Assistant`), then its blocks, indented by two columns |
| Streaming text | `StreamingText.cs` | text that arrives in pieces, with `▍` at its end while it comes |
| Reasoning | `Reasoning.cs` | `Thinking… 3 s`, then folded as `▸ Thought for 4 s`; unfolded, its text |
| Tool call | `ToolCall.cs` | mark of its state, name, summary, note and duration on one line; unfolded, its arguments and result (twelve lines at most) |
| Approval | `Approval.cs` | the card that asks before a tool runs: the tool, what it touches, the risk, Allow once, Always allow, Deny |
| Plan | `Plan.cs` | the task list with its count (`Plan 1/3`) |
| Diff | `Diff.cs` | a change to a file: path, `+2 -1`, numbered lines with `+` and `-` |
| Code block | `CodeBlock.cs` | code with its language above and line numbers |
| Composer | `Composer.cs` | the field after `>`, one line growing to five |
| Status line | `StatusLine.cs` | model, context used over its limit (warning from 80 %, danger from 95 %), the agent's state |

Each is a view of the template: most draw lines of styled pieces (`LinesView`, in `Agents/Lines.cs`), with the
theme's attributes and the marks of `Agents/Marks.cs` (Unicode, or ASCII with the symbols), and have their rendering
test in `tests/Bodyshell.Tests/AgentComponentTests.cs`. A line that cannot wrap (a tool's summary, a line of code or of
a diff) is cut at the right edge with an ellipsis; the summary gives way first, so that the counts and the duration
stay whole. Code between ``` fences in an answer is shown as a code block; nothing else of Markdown is read.

### Events

The page keeps the conversation as plain data (`Chat`, in `src/Bodyshell/Agents/Chat.cs`), and `Events.Apply`
(`Agents/Events.cs`) applies one event to it. It is pure: the time the event came is one of its arguments, and the
tests of `AgentEventsTests.cs` feed it events without a clock or a terminal.

| Event | What changes |
|---|---|
| `TurnStarted` (who, text) | a turn starts |
| `ReasoningPiece` (text), `ReasoningEnded` | the reasoning grows; then it folds, with how long it took |
| `TextPiece` (text) | the answer grows |
| `PlanSet` (tasks and their states) | the plan is replaced where it stands |
| `ToolStarted` (id, name, summary, arguments) | a tool call appears, running |
| `ApprovalAsked` (id, tool, touches, risk) | the agent waits for an answer; the card takes the focus |
| `ToolEnded` (id, state, result, seconds) | the call takes its final state; its result is a text, a diff or code |
| `UsageSet` (used, limit) | the context meter moves |
| `TurnDone`, `TurnStopped`, `TurnFailed` (message) | the turn ends and the composer takes text again |

The page adds one of its own, `ApprovalAnswered` (id, decision), when you answer an approval. Always allow lasts until
the app closes: the next call of the same tool is answered at once, without a card. It is never saved.

### Plugging your agent in

The demo (`src/Bodyshell/Agents/Demo.cs`) is a script of events, each after a wait on a clock; Deny plays the steps
that cancel the call, Esc stops it, and a second message plays a shorter exchange that calls the same tool again. Its
exchange is data in English only; the page's labels are in the catalogues.

An agent is an `IAgentSource` (`Agents/AgentSession.cs`): its model's name, its context's size, `Send(text, emit)`,
which reports what happens through `emit`, `Answer(id, decision)` and `Stop()`. `emit` must be called on the app's
thread: from a task, go through `App.Invoke`. Give yours to the page in `AgentPage.SessionOf`
(`src/Bodyshell/Pages/AgentPage.cs`), in place of `new DemoAgent(clock)`:

```csharp
public sealed class MyAgent(Func<IApplication?> app) : IAgentSource
{
    private CancellationTokenSource? _stop;

    public string Model => "my-model";

    public int ContextLimit => 200_000;

    public void Send(string text, Action<AgentEvent> emit)
    {
        CancellationTokenSource stop = _stop = new CancellationTokenSource();
        emit(new TurnStarted(Who.Assistant));
        _ = Task.Run(async () =>
        {
            try
            {
                await foreach (string piece in StreamAnswer(text, stop.Token))
                {
                    app()?.Invoke(() => emit(new TextPiece(piece)));
                }

                app()?.Invoke(() => emit(new TurnDone()));
            }
            catch (Exception e) when (!stop.IsCancellationRequested)
            {
                app()?.Invoke(() => emit(new TurnFailed(e.Message)));
            }
        });
    }

    public void Answer(string id, Decision decision) => TellTheAgent(id, decision);

    public void Stop() => _stop?.Cancel();
}
```

When the answer stops, the page ends the turn at once and drops what the agent sends afterwards. The template holds
no network code and no key. The session (`AgentSession`) lives as long as the app, so the conversation, the draft and
the answer in progress go on while another page is open, and when the theme or the language makes the page anew.

### Keys

The composer is the page's first stop: Tab from the pane, or the page's number from the content, puts the focus in
it. The status bar shows the keys of the part that has the focus.

| Where | Key | Action |
|---|---|---|
| Composer | Enter | send the message |
| | Ctrl+J, or Alt+Enter where the terminal reports it | add a line |
| | ↑ in an empty composer | bring back the last message sent |
| | Esc | stop the answer in progress; with none, go back to the pane |
| | Tab | go to the conversation |
| Conversation | ↑ ↓ (k j) | choose among the blocks that fold (reasoning, tool calls) |
| | Enter, Space | fold or unfold the chosen block |
| | PgUp, PgDn | scroll (PgUp and PgDn also work from the composer, the wheel anywhere over the page) |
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
- The content box keeps the blank row under its top line that every page of this template has, so the conversation
  starts one row lower than in the shared drawings.
- Opening the page from the pane leaves the focus in the pane, as for every page of the shell; Tab then goes to the
  composer.
<!-- @bodyshell:end -->

## Adding a page

1. In `src/Bodyshell/Pages/Page.cs`, add a value to `PageId` (its place there is its place in the pane and its number
   key), its title in `PageList.Title` and its class in `PageList.Create`.
2. Create `src/Bodyshell/Pages/MyPage.cs`, a class that derives from `Page`. Its constructor adds the page's views
   from top to bottom: `Heading`, `Para`, or `Append` for any view (`gap` leaves empty rows above it). A control is also
   counted with `Control(…)`, so that Tab stops on it; it implements `IControl`, which names its keys in the status
   bar.
3. Add the page's texts to `Locales/en.json` and `Locales/fr.json`, its title (`nav.my-page`) included.
4. Add a test that draws it at 80 × 24: `new TestTerminal()`, open the page, read `Screen()`.

For a saved setting, add a property to `AppSettings` (`src/Bodyshell/Settings/AppSettings.cs`, with its line in
`FromToml` and in `ToToml`) and change it with `Shell.Change(settings => settings with { … })`, which applies and saves
it.

## Renaming the app

`create-bodyshell` already gave the app its name. To change it later:

| What | Where |
|---|---|
| Name of the command | `src/Bodyshell/Bodyshell.csproj`: `AssemblyName` |
| Name shown (and the header's mark, its first letter) | `src/Bodyshell/AppInfo.cs`: `AppName` |
| Settings folder | `src/Bodyshell/AppInfo.cs`: `ConfigFolder`, and the `BODYSHELL_CONFIG_DIR` variable (`ConfigDirVariable`) |
| Variable that asks for ASCII | `src/Bodyshell/AppInfo.cs`: `AsciiVariable` (`BODYSHELL_ASCII`) |
| Namespaces, projects and their folders | `Bodyshell.slnx`, `src/Bodyshell/`, `tests/Bodyshell.Tests/`, the `namespace` and `using` lines, `RootNamespace` and `InternalsVisibleTo` in the two project files |
| Version | `Directory.Build.props`: `Version` (shown in the About page) |
| Rights holder | `LICENSE`: add your copyright line |

A search for `bodyshell` (whatever the case) in the project finds all these places. A terminal app has no icon.

## Differences from the shared shell

The shell is the one every terminal template of create-bodyshell follows. Where Terminal.Gui makes it differ:

- No 256-colour palette: Terminal.Gui writes 24-bit colours or the terminal's 16, so a 256-colour terminal gets the
  16 colours (see [Theme](#theme)).
- "System" theme: Terminal.Gui asks the terminal for its background colour; the app follows the answer when one
  comes, else `COLORFGBG`, else the dark theme.
- The scroll bar of a page is Terminal.Gui's: it stands inside the content box, with an arrow at each end, and a page
  that scrolls is two columns narrower.
- Tabs are Terminal.Gui's `Tabs`: three rows of boxes, not one row of titles.
- The progress bar is Terminal.Gui's `ProgressBar`: it draws no glyph for the part still empty, which shows as the
  surface colour (underlined without 24-bit colours).
- The table is Terminal.Gui's `TableView`: a rule under its header, the whole row under the pointer in the
  selection's colours, no pointer glyph.
- The text field is Terminal.Gui's `TextField`, with the terminal's own cursor and no placeholder.
- Radio buttons are two columns apart below 90 columns of content (three on a wider screen), and a setting's value
  goes under its label when there is no room beside it.
- The dropdown list of the Appearance page opens under its box and pushes the page down, instead of floating over it.
- When the theme, the language or the symbols change, every view is made anew: a page opened before starts again
  from its first state.

## Third-party licences

The template is under the MIT licence (`LICENSE`). The packages it uses keep their licence: Terminal.Gui (MIT) and what
it brings (MIT, and BSD-2-Clause for Markdig and Oniguruma), Tomlyn (BSD-2-Clause); xUnit (Apache-2.0) only builds and
runs the tests. The details and the licence texts are in `THIRD_PARTY_NOTICES.md`, to ship with what you distribute.
