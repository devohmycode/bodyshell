# Bodyshell

UI templates to start desktop, web and terminal apps from, each with a ready shell (window, navigation, themes, appearance
settings, English and French), and the components an app needs, picked by profile. One command creates a project
with its own name and only the chosen components:

```bash
npm create bodyshell@latest my-agent -- --stack react --profile agent
```

Several projects from the same template live side by side: each one gets its own name, identifier, storage keys
and settings folder. Each one also carries notes for coding agents (`AGENTS.md`, read by Claude Code through
`CLAUDE.md`), the list of its colours (`docs/tokens.md`) and the checks that prove it sound
(`npx create-bodyshell verify`).

## For coding agents

The [`bodyshell` skill](skills/bodyshell/SKILL.md) takes an agent from choosing a stack to extending the app, and
every command of the tool answers in JSON with `--json` ([codes and schemas](packages/create-bodyshell/README.md#for-agents-json-and-error-codes)).

```bash
npx skills add devohmycode/bodyshell     # Claude Code, Codex, Cursor and the other agents that read skills
```

In Claude Code, the repository is also a plugin marketplace that carries the skill:

```text
/plugin install bodyshell --marketplace devohmycode/bodyshell
```

On a Claude Code older than 2.1.275: `/plugin marketplace add devohmycode/bodyshell`, then
`/plugin install bodyshell@bodyshell`. The plugin also declares the tool's MCP server, which assistants without a terminal
(Claude Desktop and others) can use on their own: `npx create-bodyshell mcp`
([its tools](packages/create-bodyshell/README.md#for-assistants-without-a-terminal-the-mcp-server)).

## Templates

| Stack | Template | Profiles |
| --- | --- | --- |
| `vue` | Vue 3 + Vite, frosted overlay, 129 components, optional Tauri 2 desktop shell | `minimal`, `agent`, `files`, `full` |
| `react` | React 19 + Vite + Tailwind CSS 4, OKLCH themes, 124 components, optional Electron shell | `minimal`, `agent`, `files`, `full` |
| `svelte` | Svelte 5 + Vite, the Vue template's look with an accent color, 71 components, optional Tauri 2 desktop shell | `minimal`, `full` |
| `solid` | SolidJS 1.9 + Vite + Tailwind CSS 4, the React template's OKLCH themes, 55 components (32 on Kobalte), optional Tauri 2 desktop shell | `minimal`, `full` |
| `angular` | Angular 22 + Tailwind CSS 4, the Solid template's OKLCH themes, 56 components (33 on the Angular CDK), optional Tauri 2 desktop shell | `minimal`, `full` |
| `avalonia` | Avalonia 12 + .NET 10, Soft or Material You theme | `minimal`, `files`, `full` |
| `winui` | WinUI 3 + .NET 10 (Windows only, not packaged): title bar drawn by the app, Mica, Mica Alt or Acrylic window, accent colour | `minimal`, `full` |
| `flutter` | Flutter 3.41 + Material 3 (Dart), for Windows, macOS, Linux and the web: navigation pane that folds, colour scheme drawn from an accent colour, the system's title bar, no plugin | `minimal`, `full` |
| `pyside` | Qt Quick + PySide6 6.12 (Python, QML), set up with uv: the system's title bar, Qt Quick's own controls dressed by a light and a dark palette, accent colour, tested without a screen | `minimal`, `full` |
| `zgx` | zgx + Luau (Rust), frosted glass window, live reload | `minimal`, `full` |
| `gpui` | GPUI as published on crates.io, through gpui-kit (Rust): Fluent palette over the window's material (Mica, Mica Alt, Acrylic), theme folders | `minimal`, `full` |
| `slint` | Slint 1.19 (Rust): title bar drawn by the app over a window without frame, Fluent palette over the window's material (Mica, Mica Alt, Acrylic), base components in .slint, English and French bundled | `minimal`, `full` |
| `gpui-ce` | GPUI Community Edition (Rust), blur inside the window, a user layer an AI agent can change through the app's MCP server | `minimal`, `agent`, `full` |
| `dioxus` | Dioxus 0.7 desktop renderer (Rust, the system's web view), built with plain cargo: the Vue template's CSS tokens and frosted veil, accent colour, frameless window with its own title bar | `minimal`, `full` |
| `egui` | egui 0.38 + eframe (Rust), an immediate-mode interface: title bar drawn by the app over a window without frame, light and dark palette with an accent colour worn by egui's widgets, the whole app driven without a window in `cargo test` | `minimal`, `full` |
| `ink` | Ink 8 + React 19 + TypeScript, a terminal app: header, foldable navigation pane, status bar with the keys, nine-colour palette with 256, 16 and no-colour fallbacks, ASCII symbols, English and French | `minimal`, `agent`, `full` |
| `textual` | Textual 8.2 (Python, TCSS), set up with uv: header, foldable navigation pane, status bar with the keys, palette with 256- and 16-colour fallbacks, NO_COLOR and ASCII symbols | `minimal`, `agent`, `full` |
| `ratatui` | Ratatui 0.30 + crossterm (Rust), a terminal app: header, foldable pane, status bar with the keys, light and dark themes with 256-colour, 16-colour and NO_COLOR fallbacks, ASCII symbols | `minimal`, `agent`, `full` |
| `bubbletea` | Bubble Tea 2 + Lip Gloss + Bubbles (Go), a terminal app: header, foldable pane, status bar with the keys, light and dark palette with 256- and 16-colour fallbacks, NO_COLOR, ASCII symbols | `minimal`, `agent`, `full` |
| `terminalgui` | Terminal.Gui 2.6 + .NET 10 (C#), a terminal app: header, foldable pane, status bar with the keys, light and dark themes with 16-colour and NO_COLOR fallbacks, ASCII symbols, the whole interface driven on a simulated terminal in `dotnet test` | `minimal`, `agent`, `full` |
| `opentui` | OpenTUI 0.9 + React 19 + TypeScript, run by Bun, a terminal app: header, foldable navigation pane, status bar with the keys, the mouse, nine-colour palette with 256, 16 and no-colour fallbacks, ASCII symbols, English and French | `minimal`, `agent`, `full` |
| `tview` | tview 0.42 + tcell 2 (Go), a terminal app built from widgets: header, foldable pane, status bar with the keys, light and dark palette with 256- and 16-colour fallbacks, NO_COLOR, ASCII symbols, the mouse on every control | `minimal`, `agent`, `full` |
| `ftxui` | FTXUI 7.0 + CMake (C++20), a terminal app: header, foldable pane, status bar with the keys, light and dark themes with 256-colour, 16-colour and NO_COLOR fallbacks, ASCII symbols, the interface tested on FTXUI's screen in memory by CTest | `minimal`, `agent`, `full` |

| Profile | What it keeps |
| --- | --- |
| `minimal` | the shell and the appearance settings |
| `agent` | AI agent and chat components: prompt input, messages, reasoning, tool calls, approvals, code, diffs, usage meters (`gpui-ce`: the AI agents pages, HTML artifacts included; `ink`, `textual`, `ratatui`, `bubbletea`, `terminalgui`, `opentui`, `tview`, `ftxui`: an Agent page in the terminal, played by a scripted demo) |
| `files` | a file browser page: places and drives, path bar, list or tiles, filter, preview |
| `full` | every module, the component gallery included |

Each template's README describes its modules; `npx create-bodyshell list` shows them all.

Every windowed template offers the same 24 base components under the same names, from `button` to `collapsible`
([docs/gui-components.md](docs/gui-components.md)). Every terminal template offers the same nine
([docs/tui-shell.md](docs/tui-shell.md)). A template keeps its other components; a name it already used answers to
the common one too, so `npx create-bodyshell add checkbox` works in every windowed template.

To change a project once it is made (a component's look, the surface effects and motion, the command palette's
commands, an agent stream played into the offline examples), see [docs/customising.md](docs/customising.md).

### Choosing a stack

What tells the stacks apart, from each template's manifest (`facets`); `npx create-bodyshell list --json` gives the
same, with two or three lines for and against each one. Given what the app needs, `recommend` ranks them and gives
the command to run:

```bash
npx create-bodyshell recommend --needs desktop,agent-ui,rust
```

<!-- create-bodyshell docs: stacks -->
| Stack | Runs on | Code | Drawn by | Desktop shell | Components one by one | Maturity |
| --- | --- | --- | --- | --- | --- | --- |
| `angular` | web, Windows, macOS, Linux | TypeScript | browser, the system's web view | Tauri | yes, and in any project of its toolkit | stable |
| `flutter` | web, Windows, macOS, Linux | Dart | native, browser | — | yes, and in any project of its toolkit | stable |
| `react` | web, Windows, macOS, Linux | TypeScript | browser | Electron | yes, and in any shadcn project | stable |
| `solid` | web, Windows, macOS, Linux | TypeScript | browser, the system's web view | Tauri | yes, and in any project of its toolkit | stable |
| `svelte` | web, Windows, macOS, Linux | TypeScript | browser, the system's web view | Tauri | yes, and in any shadcn-svelte project | stable |
| `vue` | web, Windows, macOS, Linux | TypeScript | browser, the system's web view | Tauri | yes, and in any shadcn-vue project | stable |
| `avalonia` | Windows, macOS, Linux | C#, XAML | native | — | yes, and in any project of its toolkit | stable |
| `dioxus` | Windows, macOS, Linux | Rust | the system's web view | — | yes, and in any project of its toolkit | stable |
| `egui` | Windows, macOS, Linux | Rust | native | — | yes, and in any project of its toolkit | stable |
| `gpui` | Windows, macOS, Linux | Rust | native | — | yes, and in any project of its toolkit | stable |
| `gpui-ce` | Windows, macOS, Linux | Rust | native | — | yes, and in any project of its toolkit | stable |
| `pyside` | Windows, macOS, Linux | Python, QML | native | — | yes, and in any project of its toolkit | stable |
| `slint` | Windows, macOS, Linux | Rust, Slint | native | — | yes, and in any project of its toolkit | stable |
| `winui` | Windows | C#, XAML | native | — | yes, and in any project of its toolkit | stable |
| `zgx` | Windows, macOS, Linux | Rust, Luau | native | — | yes, and in any project of its toolkit | stable |
| `bubbletea` | Windows, macOS, Linux | Go | terminal | — | yes, and in any project of its toolkit | stable |
| `ftxui` | Windows, macOS, Linux | C++ | terminal | — | yes, and in any project of its toolkit | stable |
| `ink` | Windows, macOS, Linux | TypeScript | terminal | — | yes, and in any project of its toolkit | stable |
| `opentui` | Windows, macOS, Linux | TypeScript | terminal | — | yes, and in any project of its toolkit | stable |
| `ratatui` | Windows, macOS, Linux | Rust | terminal | — | yes, and in any project of its toolkit | stable |
| `terminalgui` | Windows, macOS, Linux | C# | terminal | — | yes, and in any project of its toolkit | stable |
| `textual` | Windows, macOS, Linux | Python, TCSS | terminal | — | yes, and in any project of its toolkit | stable |
| `tview` | Windows, macOS, Linux | Go | terminal | — | yes, and in any project of its toolkit | stable |
<!-- /create-bodyshell docs: stacks -->

## Single components

In the templates whose row above says so, a component can also come on its own, with what it needs and its English
and French texts; in the others, the pieces come with their modules:

```bash
npx create-bodyshell add code-block prompt-input          # in a project made by create-bodyshell (see "list --components")
npx shadcn@latest add <url>/registry/react/code-block.json      # in any shadcn project (React)
npx shadcn-vue@latest add <url>/registry/vue/code-block.json    # in any shadcn-vue project (Vue)
npx shadcn-svelte@latest add <url>/registry/svelte/button.json  # in any shadcn-svelte project (Svelte)
npx create-bodyshell add slider --stack gpui              # in any Rust project that depends on gpui-kit 0.12 (gpui)
npx create-bodyshell add slider --stack gpui-ce           # in any Rust project that depends on gpui_ce_kit 0.3 (gpui-ce)
npx create-bodyshell add select --stack zgx               # in any Rust app on zgx with its interface in Luau (zgx)
npx create-bodyshell show code-block --stack react        # its page: props, events, slots, texts (--json for a machine)
```

The 124 React, 129 Vue and 71 Svelte components are available as registries in [`registry/`](registry/README.md), which also
gives their addresses on GitHub. gpui-ce's 36 components (its 24 base components, six more, its five agent components and
the look they share) are published there too, in Bodyshell's own format: create-bodyshell installs them one by one, the
base item first, into a project it made or into any other `gpui_ce_kit` 0.3 project. What such a project needs first,
and the commands, are in [Installing a gpui-ce component](registry/README.md#installing-a-gpui-ce-component). The
other native templates publish theirs the same way, each for any project of its toolkit:
[gpui](registry/README.md#installing-a-gpui-component) (`gpui-kit` 0.12),
[pyside](registry/README.md#installing-a-pyside-component) (PySide6 6.12, with uv),
[slint](registry/README.md#installing-a-slint-component) (Slint 1.19.1),
[zgx](registry/README.md#installing-a-zgx-component) (an app on zgx, its interface in Luau),
[dioxus](registry/README.md#installing-a-dioxus-component) (Dioxus 0.7.10),
[winui](registry/README.md#installing-a-winui-component) (WinUI 3 on the Windows App SDK 2.7),
[egui](registry/README.md#installing-an-egui-component) (eframe 0.38.0),
[flutter](registry/README.md#installing-a-flutter-component) (Flutter on Dart 3.11) and
[avalonia](registry/README.md#installing-an-avalonia-component) (Avalonia 12.1).

In a React or Vue project, a new page or component is written the way the template writes its own, texts in both
languages, route, link or gallery section included:

```bash
npx create-bodyshell new page reports --title Reports --title-fr Rapports --icon ChartBar
npx create-bodyshell new component status-note --title "Status note" --title-fr "Note d'état"
```

## Repository

| Folder | |
| --- | --- |
| `packages/create-bodyshell` | the command line tool ([README](packages/create-bodyshell/README.md)) |
| `templates/<stack>` | one template per stack, with its `bodyshell.template.json` manifest |
| `registry/` | the React, Vue and Svelte components as shadcn, shadcn-vue and shadcn-svelte registries, and those of the native templates (avalonia, dioxus, egui, flutter, gpui, gpui-ce, pyside, slint, winui, zgx) and of the terminal templates ratatui, terminalgui, textual, bubbletea and ink, in Bodyshell's own format, generated from the templates ([README](registry/README.md)) |
| `skills/bodyshell` | the skill that guides a coding agent from choosing a stack to extending the app ([SKILL.md](skills/bodyshell/SKILL.md)); `create-bodyshell docs` writes its tables of stacks, profiles, components and errors |
| `scripts/` | `mark-gpui-ce-french.py`, which marks gpui-ce's French texts by module, `test-registry.sh`, which installs a registry into a new project, `test-native-registry.sh`, which adds every item of a native registry to a project made by create-bodyshell and to one made by `cargo new`, `uv init`, `flutter create`, `go mod init` or by hand (with, in `native-registry/`, a page of every component for zgx and winui, a window of every component and its tests for avalonia, a screen of every component and its tests for terminalgui, ink and opentui, and a page of every component and its tests for solid), and `test-media-contracts.mjs`, which tests the media and generation contracts ([docs/media.md](docs/media.md)) on their React and Vue copies, `check-component-tests.mjs`, which checks that the Vue, React, Solid and Angular templates share one list of checks for their base components ([docs/gui-components.md](docs/gui-components.md)), and `agent-scenarios.mjs`, which replays eight requests by an agent with no interface (`claude -p` with the `bodyshell` skill), each judged by `verify` or the project's files, for a release. The Vue, Svelte, Solid, Avalonia, WinUI and zgx templates carry their own translation check (`scripts/check-messages.mjs`), which their projects run with `npx create-bodyshell verify` |

A template is a working app: open its folder and run it as it is, every module included. The manifest says which
files, packages and marked blocks belong to each module, so that `create-bodyshell` can leave out the ones a profile
does not keep. Its format: [`bodyshell.template.schema.json`](packages/create-bodyshell/schema/bodyshell.template.schema.json).

### Working on a template

```bash
cd packages/create-bodyshell
npm install
npm test                                   # the tool's own tests
npm run check-templates                    # generates every profile of every template
node dist/cli.js docs --source ../..       # writes the table of stacks above from the manifests' facets
node dist/cli.js my-test --stack vue --profile files --source ../.. --no-git
```

Code, comments and documentation are in English; every template ships English and French translations, English by
default.

### Releases

A template is released by tagging the repository `<stack>-v<version>` (for example `react-v1.0.0`):
`create-bodyshell` takes the latest release of the stack unless `--version` or `--ref` says otherwise. Until the
first release, it takes the default branch.

The tool is released on npm by tagging the repository `create-bodyshell-v<version>`, the version of its
`package.json`: the Release workflow (`.github/workflows/release.yml`) tests it, then publishes it with a
provenance statement. It publishes as the package's trusted publisher on npmjs.com, through GitHub's OIDC identity,
without a token. Run by hand, the workflow tests and packs without publishing.

## Licence

The tool and the repository's own files are under the MIT licence. Each template keeps the licence and the
third-party notices of the projects it comes from (in its folder: `LICENSE` and
`THIRD_PARTY_NOTICES.md`).
