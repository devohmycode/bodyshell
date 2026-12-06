# Changelog

The notable changes to this repository: the `create-bodyshell` tool, the templates and their shared rules. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

The tool's version is the one in `packages/create-bodyshell/package.json`. Each template is released on its own,
with a tag `<stack>-v<version>` (for example `react-v1.0.0`), and its changes are listed below under its name.

## [Unreleased]

Nothing is released yet: `create-bodyshell` takes templates from the default branch until a stack has its first tag.

### Added

#### Tool: `create-bodyshell` 0.1.0

- **Making a project.** Creates a project from a template, keeping only the modules of a profile (`--profile`,
  `--with`, `--without`). It gives the app its name, slug and identifier, and can install it (`--install`).
- **Commands:**
  - `list` and `show` describe templates and components;
  - `add` adds a module or a component to an existing project;
  - `new page` and `new component` write a page or a component shaped as the template's own (React, Vue);
  - `verify` runs a project's own checks, then the contrast of its colours;
  - `recommend --needs` ranks the templates for what an app needs;
  - `mcp` serves the same tools to assistants without a terminal.
- **For the repository:**
  - `check` tests every template against [docs/template-checklist.md](docs/template-checklist.md) and generates
    each profile;
  - `tokens`, `registry` and `docs` write the colour contracts, the component registries and the generated tables,
    and `--check` verifies them.
- **For agents.** Every command answers in JSON with `--json`, with stable error codes.

#### Templates

Twenty-three templates, each a working app in English and French.

- **Web, with an optional desktop shell:**
  - `vue` (Tauri);
  - `react` (Electron);
  - `svelte`, `solid` and `angular` (Tauri).
- **Desktop:**
  - .NET: `avalonia`, `winui`;
  - Dart: `flutter`;
  - Python: `pyside` (Qt Quick);
  - Rust: `zgx`, `gpui`, `gpui-ce`, `slint`, `dioxus`, `egui`.
- **Terminal:**
  - `ink` (TypeScript), `textual` (Python), `ratatui` (Rust), `bubbletea` (Go);
  - `terminalgui` (C#), `opentui` (TypeScript), `tview` (Go), `ftxui` (C++).

#### Shared rules

- **Windowed templates.** They offer the same 24 base components under the same names, from `button` to
  `collapsible` ([docs/gui-components.md](docs/gui-components.md)). `check` enforces it (item L8), and a name a
  template already used answers to the common one as an alias.
- **Terminal templates.** They share one shell, its keys, palette and nine base components
  ([docs/tui-shell.md](docs/tui-shell.md)). Their `agent` profile adds an Agent page
  ([docs/tui-agent.md](docs/tui-agent.md)).
- **Optional profiles.** Some templates offer an `agent` profile (AI agent and chat components) or a `files` profile
  (a file browser page).
- **Colours.** Every template's colours are described in `tokens.json`, and their contrasts reach 4.5:1.

#### Maturity

The Templates workflow builds and tests every profile of every template, and every template is `stable`. `flutter`
and `winui` became `stable` once their colours had a contract (`tokens.json`): `tokens` reads Dart constants
(`dart` format) and WinUI's theme dictionaries (`axaml` format). `textual` became `stable` once a test, run in a
pseudo-terminal on Linux and macOS, showed that it gives the terminal back on q, on Ctrl+C and after a crash; after
a crash it now also ends with code 1.

Every template that lists macOS among its platforms is also built and tested on macOS, `flutter` aside. Building
there brought fixes: the `dioxus` window builder (a warning on macOS), tests of `egui` and `pyside` that expected
Windows's title bar or shortcut keys, and the settings folder of `avalonia` and `terminalgui`, now
`~/Library/Application Support` on macOS as their READMEs said. Tests of the `ink` conversation read the screen after
fixed delays and sometimes found it not yet drawn on a slow runner; they now wait until it shows what they check.

#### Registries, skill and CI

- **Registries.** The React, Vue and Svelte components install one by one in any shadcn, shadcn-vue or shadcn-svelte
  project (`registry/`).
- **Skill.** The `bodyshell` skill and its Claude Code plugin take an agent from choosing a stack to extending the
  app.
- **CI.** A GitHub Actions workflow builds and verifies every profile of every template, on macOS too for every
  template that lists it, `flutter` aside. A pull request builds only the templates it changes (`templates/<stack>/`,
  `registry/<stack>/`), and all of them when it changes the tool, the workflow, `scripts/` or `docs/*.md`; the tool's
  own job runs every time. A push to main and a run started by hand build everything. The `templates passed` job
  fails when any job failed, so it and `create-bodyshell` are the checks to require.
