# Bodyshell

Notes for coding agents working on this app. It was started from the `terminalgui` template of create-bodyshell: a
terminal app in C# on Terminal.Gui 2 and .NET 10. [README.md](README.md) says everything at length; this file is the
short version.

## Commands

```bash
dotnet restore                        # once: downloads the packages
dotnet run --project src/Bodyshell    # runs the app in this terminal (q quits)
npx create-bodyshell verify           # after every change: dotnet build, dotnet test, colour contrast
```

`verify` runs the checks that `bodyshell.json` lists (`dotnet build`, then `dotnet test --no-build`: rendering on a
simulated terminal, keys, settings, palette, translations) then checks that every text stays readable on what it
stands on. A change is done when it passes; `--json` gives its result to a program. The build stops on any compiler
warning.

Never drive the interface by looking at a real terminal: the tests draw it on Terminal.Gui's driver with no terminal
behind it. `new TestTerminal()` (`tests/Bodyshell.Tests/TestTerminal.cs`) starts the whole app; `Screen()` returns the
screen as rows of text, `Press(Key.Tab)` and `Type("q")` send keys, `Click` and `Wheel` the mouse, `Advance` moves the
clock. `new ComponentHost<T>(theme => …)` does the same for one component.
<!-- @bodyshell:if agents -->
For the Agent page, give the shell a session on a `ManualClock` (`src/Bodyshell/Agents/Clock.cs`) before the page
opens, `AgentPage.Use(terminal.Shell, new AgentSession(new DemoAgent(clock), clock))`, and move the demo on with
`clock.Advance(…)`, as `tests/Bodyshell.Tests/AgentPageTests.cs` does; without it, the demo plays on the app's timers,
which `Advance` moves.
<!-- @bodyshell:end -->

## Where things are

- The shell (header, navigation pane, content area, status bar, help) and the keys, the mouse and the size that move
  it: `src/Bodyshell/Shell/`, `AppShell.cs` first. The entry point, which takes the terminal and gives it back:
  `src/Bodyshell/Program.cs`. The app's name, its settings folder and its variables: `src/Bodyshell/AppInfo.cs`.
- Pages: `src/Bodyshell/Pages/`, one file each; `Page.cs` holds the list of pages (`PageId`, `PageList`) and `Page`,
  the column of views a page lays out.
- Components: `src/Bodyshell/Components/`, one file each: Terminal.Gui's own view in the template's theme where it has
  one (`ListView`, `TableView`, `TextField`, `CheckBox`, `Tabs`, `Dialog`, `ProgressBar`, `Button`), else a small view.
- Colours: `Palette` (`src/Bodyshell/Theming/Palette.cs`) reads the 24-bit values of `Theming/light.json` and
  `dark.json` and holds the 16-colour fallback; `Theme` turns them into attributes and schemes. `docs/tokens.md` lists
  each colour with its role and the pairs that must stay readable; `tokens.json` holds the same for tools. Drawing
  characters, Unicode and ASCII: `src/Bodyshell/Theming/Symbols.cs`.
- Every text, in English and French: `src/Bodyshell/Locales/en.json` and `fr.json`, read by
  `src/Bodyshell/Localization/I18n.cs`.
- Settings and their file `settings.toml`: `src/Bodyshell/Settings/`; what the terminal can show (colour depth,
  Unicode, language): `src/Bodyshell/Platform/TerminalEnv.cs`; the Appearance page: `Pages/AppearancePage.cs`.
<!-- @bodyshell:if gallery -->
- The Components page, which shows the nine base components: `src/Bodyshell/Pages/ComponentsPage.cs`, with its texts
  in `Locales/gallery.en.json` and `gallery.fr.json` and its tests in `tests/Bodyshell.Tests/GalleryTests.cs`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if agents -->
- The Agent page: `src/Bodyshell/Pages/AgentPage.cs`. Its eleven components: `src/Bodyshell/Agents/Components/`. The
  conversation as data: `Agents/Chat.cs`; the events and `Events.Apply`, the pure function that applies one:
  `Agents/Events.cs`. Where events come from (`IAgentSource`) and the session that outlives the page's views
  (conversation, draft, Always allow): `Agents/AgentSession.cs`; the demo that plays a script: `Agents/Demo.cs`. Its
  texts: `Locales/agents.en.json` and `agents.fr.json`; its tests: `tests/Bodyshell.Tests/Agent*.cs`.
<!-- @bodyshell:end -->
- Tests: `tests/Bodyshell.Tests/`, on xUnit v3. They run one after the other (`TestSetup.cs`).
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows is a key of both `en.json` and `fr.json`, asked for with `I18n.T("key")`, the key
   written as a literal; never a text written in a page. `dotnet test` fails when a key is missing or left over.
2. Colours and emphasis come from the theme's grounds (`Theme.Page.Text`, `.Muted`, `.Accent`, `.Selected(focused)`…,
   or a ground's `Scheme` for a Terminal.Gui view), never a written colour, so that the 16-colour and `NO_COLOR`
   fallbacks keep working. Characters that are not ASCII come from `Theme.Symbols`, so that the ASCII choice keeps
   working; a box gets its border from `Box.Frame`.
3. The shell must fit in 80 × 24 and stay usable down to 60 × 20: the tests of `ShellTests.cs` check both.
4. A page builds its views once, in its constructor, with `Heading`, `Para` and `Append`; a view whose height depends
   on its width implements `IFlowItem`. A control implements `IControl` and is counted with `Control(…)`.
5. A dialog opens through `Shell.Confirm` and a notification through `Shell.Notify`; nothing in a page starts a loop
   of its own (`app.Run`), which a test could not drive. Time comes from the app's timers (`App.AddTimeout`).
6. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
7. Run `npx create-bodyshell verify` before saying a change is done.
<!-- @bodyshell:if agents -->
8. On the Agent page, components draw the state they are given and never call a model; every change to the
   conversation goes through an event and `Events.Apply` (and its test). A real agent replaces the demo as an
   `IAgentSource` ([Plugging your agent in](README.md#plugging-your-agent-in)); keep API keys and network code out of
   the template's files.
<!-- @bodyshell:end -->

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Translations](README.md#translations).
- A component: [Components](README.md#components).
- The app's name: [Renaming the app](README.md#renaming-the-app).
<!-- @bodyshell:if agents -->
- The Agent page, its events and keys: [Agent page](README.md#agent-page).
<!-- @bodyshell:end -->
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
- One component alone, the agent components too (`conversation`, `composer`…), comes in the same way with
  `npx create-bodyshell add <component>`: [Components one by one](README.md#components-one-by-one).
