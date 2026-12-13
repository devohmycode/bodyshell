---
name: bodyshell
description: Start an app from a Bodyshell UI template (web, desktop or terminal, on Vue, React, Svelte, Solid, Angular, Avalonia, WinUI, Flutter, Qt Quick with PySide6, GPUI, Slint, Dioxus, egui, zgx, Ink, Textual, Ratatui, Bubble Tea, Terminal.Gui, OpenTUI, tview or FTXUI) and grow it with the create-bodyshell command line, from choosing the stack to creating the project, adding modules and components, changing colours and texts, adding pages and checking the result. Use when the person asks for a new app, an app shell, an AI agent or chat interface, a file browser or a terminal app from these templates, or works in a project that has a bodyshell.json.
---

# Bodyshell

Bodyshell is a set of UI templates, one per stack. Each is a working app with its shell (window, navigation, themes,
appearance settings, English and French). `create-bodyshell` makes a project from one, with only the modules of a
profile, and later adds modules, components and pages, and checks the result. Every command answers with one JSON
object when given `--json`.

## The path

1. **Choose the stack.** `npx create-bodyshell recommend --needs <needs> --json` ranks the templates for what the app
   needs and gives the command that creates the project. When the first ones tie, or a need is met by none, ask the
   person. [Choosing a stack](references/choose-stack.md)
2. **Create the project.** `npx create-bodyshell <folder> --stack <stack> --profile <profile> --json`, then the
   commands of its `next`, in the project's folder. [Creating a project](references/create.md)
3. **Check it.** `npx create-bodyshell verify --json` in the project once its dependencies are installed, and again
   after every change.
4. **Take components.** `list --stack <stack> --components --json`, `show <component> --json`, `add <name> --json`.
   gpui's, gpui-ce's, dioxus's, slint's, egui's, pyside's, zgx's, winui's, flutter's, avalonia's, ratatui's,
   terminalgui's, textual's, bubbletea's, ink's, opentui's, tview's, ftxui's, solid's and angular's components also
   install into a Rust, Python, WinUI 3, Flutter, Avalonia, Terminal.Gui, Textual, Go, Ink, OpenTUI, CMake, Vite and
   SolidJS or Angular project not made by create-bodyshell: `add <name> --stack gpui-ce --json` (or `--stack gpui`,
   `--stack dioxus`, `--stack slint`, `--stack egui`, `--stack pyside`, `--stack zgx`, `--stack winui`,
   `--stack flutter`, `--stack avalonia`, `--stack ratatui`, `--stack terminalgui`, `--stack textual`,
   `--stack bubbletea`, `--stack ink`, `--stack opentui`, `--stack tview`, `--stack ftxui`, `--stack solid`,
   `--stack angular`) at its root (winui, avalonia and terminalgui: in the folder of its `.csproj`; bubbletea and
   tview: where `go.mod` is, then `go mod tidy`; ink, opentui, solid and angular: where its
   `package.json` is, which takes native items only when `--stack` or `--registry` names the registry, then
   `npm install` or, for opentui, `bun install`; ftxui: where the `CMakeLists.txt` that fetches FTXUI is, then
   `include(cmake/Components.cmake)` and `use_components(<target>)` in it) brings the base item first.
   [Components](references/components.md)
5. **Customize it.** Colours from the project's `docs/tokens.md`, texts in English and in French.
   [Customizing](references/customize.md)
6. **Extend it.** `new page` and `new component` in React and Vue; the recipes of the project's `AGENTS.md` elsewhere.
   [Extending](references/extend.md)

When a command fails, its answer has an `error` with a `code` and a `hint`: [When something fails](references/troubleshooting.md).

## Rules

- Pass `--json` and read the answer; never guess from the text a person sees. The JSON object is the whole of
  standard output; the progress goes to standard error, so read standard output alone (`2>/dev/null`, or apart).
- Write `npx create-bodyshell <folder> …`, not `npm create bodyshell@latest … -- …`, whose `--` is easy to lose.
- Pin the template: `--version <x.y.z>` when the stack has releases (`list --json` gives `releases`). A project
  records its version in `bodyshell.json`, and every later command takes the template at that version.
- In a project, read its `AGENTS.md` first: it holds that template's commands, layout, rules and recipes.
- Every text in English and in French; every colour from the tokens, never a literal.
- Commit before `add`: it merges the template's code into the project and refuses uncommitted changes.
- Never edit `bodyshell.json` by hand: create-bodyshell writes it and reads it.
- A change is done when `verify` passes.
