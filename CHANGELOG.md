# Changelog

The notable changes to this repository: the `create-bodyshell` tool, the templates and their shared rules. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

The tool's version is the one in `packages/create-bodyshell/package.json`. Each template is released on its own,
with a tag `<stack>-v<version>` (for example `react-v1.0.0`), and its changes are listed below under its name.

## [Unreleased]

No template is released yet: `create-bodyshell` takes templates from the default branch until a stack has its first
tag. The tool's own releases, published to npm, follow this section.

### Added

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
- **Edges and badges.** `tokens` and `verify` also check the edges of the controls (3:1 at least) and the badges written
  over a wash of their own colour, where the manifest describes them (`tokens.edges`, `tokens.badges` and `tokens.wash`).
  gpui-ce does, and so do react and vue for their edges: their fields, check boxes, round options and switches had one
  hard to see (about 1.3:1), and now reach 3:1 at least in every theme.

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
  project, and gpui-ce's in any `gpui_ce_kit` 0.3 project (`registry/`).
- **Slint's native registry.** Each of slint's 24 base components has its own `.slint` file and installs alone, with
  `create-bodyshell add`, into any Slint 1.19.1 project (`registry/slint/`), its French texts merged into the
  project's gettext catalogue. CI installs every item into a project the tool made and into one made by `cargo new`.
- **Dioxus's native registry.** Each of dioxus's 24 base components has its own `rsx!` file and style sheet in
  `src/components/` (the checkbox and the switch, the card and the confirm dialog got files of their own), and so do
  its 23 liquid glass components, each with its part of the glass's engine. They install alone, with
  `create-bodyshell add`, into any Dioxus 0.7.10 project (`registry/dioxus/`). The base item holds the theme's
  colours, the rules the components share, the icons and the translation code, which now takes its language from
  the app (`i18n::follow`). CI installs every item into a project the tool made and into one made by `cargo new`.
- **Skill.** The `bodyshell` skill and its Claude Code plugin take an agent from choosing a stack to extending the
  app.
- **CI.** A GitHub Actions workflow builds and verifies every profile of every template, on macOS too for every
  template that lists it, `flutter` aside. A pull request builds only the templates it changes (`templates/<stack>/`,
  `registry/<stack>/`), and all of them when it changes the tool's sources, the workflow or a script the template jobs
  run; the tool's own job runs every time, and checks `docs/*.md`. A push to main and a run started by hand build everything. The `templates passed` job
  fails when any job failed, so it and `create-bodyshell` are the checks to require.
- **Release.** A second workflow publishes `create-bodyshell` to npm, with provenance, when the repository is tagged
  `create-bodyshell-v<version>`.
- **Component tests of the web templates.** `vue`, `react`, `solid` and `angular` drive their Components page in
  Chromium (Playwright) and test the 24 base components: the keyboard and the focus, roles and names, Escape, the
  disabled states, and an axe audit of the page in the light and the dark theme. The tests are in
  `tests/components`, in the `gallery` module; `verify` runs them (`npm run test:components`), and so does CI on the
  `full` profiles. The four templates share one list of checks, which `scripts/check-component-tests.mjs` compares.
  What the tests found is fixed:
  - the `destructive` button's text read at 4:1 in the light theme (react, solid, angular);
  - react's separators had no thickness, and its toasts no warning look and no action;
  - vue's `menu-select` did not answer the keyboard and its name hid its value; an empty `list` was an empty list
    box; `switch-control` had no disabled state;
  - solid's dialogs named their close buttons "Dismiss" in English, its slider held a hidden second slider, its
    vertical separator and text area did not keep their size, and a tooltip could stay open on Escape;
  - a text area now takes a label, a hint and an error like a text field, and every gallery shows the disabled
    states, the vertical separator and the disabled menu item the base components promise.

### Security

- **terminalgui: System.Text.Json 11.0.1.** Terminal.Gui 2.6.0 brings System.Text.Json 11.0.0, which two advisories
  name (CVE-2026-128145 and CVE-2026-136570, a denial of service). The template pins 11.0.1 for every project of its
  solution, the base item of its registry asks a project made otherwise to reference it, and the registry's test no
  longer lets an advisory pass.

## [create-bodyshell 0.6.0] - 2026-12-19

The templates on the default branch now need this version: gpui-ce's live Claude Code agent is a module kept on
request, which 0.5.0 would put in the `full` profile.

### Added

- **Modules kept on request.** A module marked `"onRequest": true` is in no profile, `"*"` included: a project has it
  only when created with `--with <module>`, or given it later with `add`. For what an app should not do unless chosen,
  such as driving a program installed on the machine. `check` refuses a profile that lists one (item E3) and
  generates the `full` profile with it, so its code is still built; `list` shows it as "only with --with".

## [create-bodyshell 0.5.0] - 2026-12-18

The templates on the default branch now need this version: vue's translations hold a `project:` marker, which 0.4.0
refuses, so it cannot make a vue project from them.

### Added

- **`project:<module>` in code markers.** A block marked `@bodyshell:if project:<module>` stays when the project
  itself has the module, and not when `add` brings the module along for a component alone: a component added on its
  own gets its owner's translations without the owner's settings. `check` accepts the name when the module exists
  (item F1).

### Fixed

- **`add` reads large patches.** Adding a module whose patch is larger than Node's default output buffer of `git`
  stopped with an error; the buffer is now 256 MiB.
- **`tokens` rounds no contrast across a threshold.** A pair at 2.996:1 or 4.496:1 was shown, and judged, as 3:1
  or 4.5:1. A ratio that rounding would lift to a threshold now keeps its full precision, so it fails or warns as it
  should.

## [create-bodyshell 0.4.0] - 2026-12-14

Every template now has a registry: ftxui, solid and angular join the twenty of 0.3.0, so `add` installs the
components of the last terminal template and of two web templates in Bodyshell's native format. The tool learns
what they need: CMake toolkits and C++ catalogues, TypeScript catalogues whose texts sit in groups, the packages a
style sheet imports, and the packages a component of a scanned folder declares.

### Added

- **FTXUI's native registry, and CMake toolkits.** ftxui's 12 base components and the 11 components of its Agent page
  install alone, with `create-bodyshell add`, into any CMake project that fetches FTXUI 7 (`registry/ftxui/`), and the
  agent components into a `minimal` project, without the page; every native terminal template now has a registry. The
  native format gains a C++ toolkit: `"ecosystem": "cmake"` names what `CMakeLists.txt` fetches, by the version its
  `FetchContent_Declare` gives in its `GIT_TAG` or its `URL` (or a `find_package` asks for), and a component declares
  no package. Texts may be kept in C++ catalogues (`src/i18n/en.hpp`: a list of `{"key", "text"},` lines), which the
  base item brings and `add` merges into by key. In the template, the sources of the base and of each component moved
  from `CMakeLists.txt` to `cmake/Components.cmake`, a file of the base item, one block per component, which
  `use_components(<target>)` builds into a target; the agent components' marks and texts sit in blocks of their own,
  and the language's name is a text of each catalogue (`lang.name`), so that the base's lists are never empty. CI
  installs every item into a project the tool made and into a CMake project written by hand, on Linux, Windows and
  macOS, with warnings as errors, and draws every component in both languages and both symbol sets.
- **Solid's native registry.** solid's 55 components (the 24 base components, eight other general ones and the 23 of
  liquid glass) install alone, with `create-bodyshell add`, into any Vite app in TypeScript that asks for SolidJS
  1.9.20, with Tailwind CSS 4 (`registry/solid/`, named with `--stack solid` or `--registry`), in Bodyshell's native
  format rather than a shadcn-style one. The base item holds the colour tokens and their Tailwind names, the
  components' animations and reduced motion: in the template they moved from `src/index.css` to
  `src/components/ui/theme.css`, which `src/index.css` imports and the tokens contract now reads. Each component adds
  the packages its file imports (Kobalte, `class-variance-authority`, `cn`, `lucide-solid`) to `package.json`; its
  words come from the app in its `labels` property, so it brings no text. The tool now publishes the packages a
  component of a scanned folder declares (`components.items.<name>.packages`). CI installs every item into a project
  the tool made and into a Vite app written by hand, whose tests drive a page of every component in Chromium.
- **Angular's native registry.** angular, a web template like solid, publishes its 24 base components, the
  rest of its components on the Angular CDK and its 23 liquid glass components in Bodyshell's native format
  (`registry/angular/`, named with `--stack angular` or `--registry`): each standalone component installs alone, with
  `create-bodyshell add`, into a `minimal` project or into any Angular 22 app with Tailwind CSS 4. The base item holds
  the theme, now in `src/components/ui/theme.css` (colour tokens, Tailwind theme, the rules every component takes for
  granted), which `src/styles.css` imports, and the English and French catalogues. A component's rules sit in a block
  of the theme, its texts in a group of the catalogues, both marked for it; the progress bar's value text is now
  `"{value}%"` rather than a function, and `tw-animate-css` is a dependency of the app, no longer a development one.
  The tool reads TypeScript catalogues whose texts sit in groups (`ui.dialog.close`, carried with `"nested": true`
  and put into their groups by `add`), the packages a style sheet imports, and a toolkit the template pins at a
  version the items' range takes. CI installs every item into a project the tool made and into an app written as
  `ng new` makes it (`registry angular`).
## [create-bodyshell 0.3.0] - 2026-12-13

The terminal templates get native registries: ratatui, terminalgui, textual, ink, opentui, bubbletea and tview join
the ten of 0.2.0. The tool learns what they need: npm and Go toolkits and packages, TypeScript catalogues, projects
on Bun, and a Go module's path in the imports of its files.

### Added

- **Ratatui's native registry, the first of a terminal template.** ratatui's 12 base components and the 11 components
  of its Agent page install alone, with `create-bodyshell add`, into any Ratatui 0.30 project (`registry/ratatui/`),
  and the agent components into a `minimal` project, without the page. The base item holds the palette with its
  colour fallbacks, the Unicode and ASCII symbols, text in terminal columns, the translation code and the keys the
  components share; the agent components share `agent-model`, the conversation's data, and the demo is an item too.
  A component's symbols and French texts sit in blocks of their own. `registry/README.md` says what a terminal item is,
  for the other terminal templates. CI installs every item into a project the tool made and into one made by
  `cargo new`, on Linux, Windows and macOS.
- **Terminal.Gui's native registry.** terminalgui's 14 base components and the 11 components of its Agent page install
  alone, with `create-bodyshell add`, into any C# project on Terminal.Gui 2.6 (`registry/terminalgui/`), and the agent
  components into a `minimal` project, without the page. The base item holds the palette with its colour fallbacks,
  the Unicode and ASCII symbols, the translation code and what the components share (boxes, wrapped text, text in
  terminal columns, the keys), named by the project's root namespace; the agent components share `agent-model`, the
  conversation's data with its marks, and the demo is an item too. Their texts are keys of `Locales/agents.*.json`,
  listed by component in the manifest. CI installs every item into a project the tool made and into a console project
  written by hand, whose tests draw every component on a simulated terminal, on Linux, Windows and macOS.
- **Textual's native registry.** textual's 12 base components, each now in a module of its own, and the 11 components
  of its Agent page install alone, with `create-bodyshell add`, into any Textual 8.2 project set up with uv
  (`registry/textual/`), and the agent components into a `minimal` project, without the page, with their stylesheet.
  The base item holds the palette as Textual themes with its colour fallbacks, the Unicode and ASCII symbols, the
  translation code and the components' package; each component's TCSS rules and texts (the keys it answers among
  them) sit in blocks of their own. CI installs every item into a project the tool made and into one made by
  `uv init`, on Linux and macOS, and drives every component in both languages, symbol sets and colour depths.
- **Ink's native registry, and npm packages in native items.** ink's 12 base components and the 11 components of its
  Agent page install alone, with `create-bodyshell add`, into any Node package in TypeScript that asks for Ink 8
  (`registry/ink/`, named with `--stack ink` or `--registry`), and the agent components into a `minimal` project,
  without the page. The native format gains another kind of package: a toolkit may be an npm package
  (`"ecosystem": "npm"`, read from `package.json`), and an item's `packages.npm` go into the `dependencies` of
  `package.json`; since that file holds no marker, `check` compares the packages a component declares with those its
  own files import. Texts may be kept in TypeScript catalogues (`src/i18n/en.ts`: an object, one text a line), which
  the base item brings and `add` merges into by key. The base item holds the palette with its colour fallbacks, the
  Unicode and ASCII symbols, the catalogues and the context the components read; in the template, the types they
  are written with moved to the theme and the catalogues, the names of the settings' values to `src/i18n/names.ts`,
  and the session takes the demo from the Agent page instead of naming it. CI installs every item into a project
  the tool made and into a Node package written by hand, on Linux and macOS, and drives a screen of every component
  in both languages and both symbol sets.
- **OpenTUI's native registry, on Bun.** opentui's 12 base components and the 11 components of its Agent page install
  alone, with `create-bodyshell add`, into any Bun package in TypeScript that asks for OpenTUI 0.9.13
  (`registry/opentui/`, named with `--stack opentui` or `--registry`), and the agent components into a `minimal`
  project, without the page. It follows ink's pattern; its base item also brings the keys the components read. In a
  project on Bun (a `bun.lock`, a `packageManager` `bun@…` or an `engines.bun`), `add` names `bun add` and
  `bun install` in its hints in place of npm's commands. In the template, as in ink, the types the theme and the
  catalogues are written with moved to them, the names of the settings' values to `src/i18n/names.ts`, and the
  session takes the demo from the Agent page. CI installs every item into a project the tool made and into a Bun
  package written by hand, on Windows, Linux and macOS, and drives a screen of every component on OpenTUI's test
  renderer in both languages and both symbol sets.
- **Bubble Tea's native registry, and Go modules.** bubbletea's nine base components and the 11 components of its
  Agent page install alone, with `create-bodyshell add`, into any Go module that requires Bubble Tea 2.2 or a later v2
  (`registry/bubbletea/`), and into a project the tool made without their module, which then builds as it stands. The
  tool reads Go modules as a kind of package: a component declares them in `packages.go`, `check` compares them with
  its blocks of `go.mod` (the components that share a module share its block), `add` reads the toolkit's version in
  `go.mod`, requires the modules there and fills the module's path in the files' imports. The template's texts moved
  from Go maps to JSON catalogues built into the app (`internal/i18n/locales`), which hold each component's texts by
  key. The base item holds the palette with its colour fallbacks, the Unicode and ASCII symbols, the translation code,
  text in terminal cells and the frame; each item brings its test. CI installs every item into a project the tool made
  and into one made by `go mod init`, on Linux and macOS, where gofmt and `go vet` must find nothing.
- **tview's native registry.** tview's nine base components, the button, radio group, dropdown, setting row and
  scrolling column its pages are built with, and the 11 components of its Agent page install alone, with
  `create-bodyshell add`, into any Go module that requires tview 0.42 (`registry/tview/`), and into a project the tool
  made without their module. Each is a tview primitive in its own file, with its test beside it. As bubbletea's, the
  template's texts moved from Go maps to JSON catalogues built into the app (`internal/i18n/locales`), the variable
  that asks for ASCII left the symbols for `internal/theme/env.go`, and the `Source` a real agent implements left the
  demo for `internal/agent/source.go`. The base item holds the palette with its colour fallbacks, the Unicode and
  ASCII symbols, the translation code, text drawn in terminal cells, the text, line and rule, and the frame and cards.
  CI installs every item into a project the tool made and into one made by `go mod init`, on Linux and macOS, where
  gofmt and `go vet` must find nothing.

### Fixed

- **`add` keeps each file's line endings.** Where git's `core.autocrlf` is on, as Git for Windows sets it, the patch
  that adds a module or a component to a project made by the tool turned every file it touched to CRLF, beside the
  line feeds the project was made with, and `gofmt` then reported them. The template's files now keep their line
  feeds, and a file of the project whose lines all end in CRLF keeps them.
- **The toolkit's errors name every ecosystem.** `E_TOOLKIT_MISSING` and `E_TOOLKIT_VERSION` spoke of `Cargo.lock`
  alone: they now name the files the other ecosystems read, and the hint no longer asks a Go or npm project for a
  crate.
- **No Dart package in a component's `packages`.** The schemas of the manifest and of a native item offered
  `packages.pub`, which neither `check` nor `add` reads: they no longer do. `pub` stays the ecosystem of a Dart or
  Flutter toolkit.
- **The native registries' test stops at a failing step.** In the Cargo, pip, Luau and Dart cases of
  `scripts/test-native-registry.sh`, only a build's last command decided: a warning of `compileall` or an issue that
  `flutter analyze` reports passed when the tests after it passed.

## [create-bodyshell 0.2.0] - 2026-12-11

Every native template now has a native registry: winui, egui, avalonia and flutter join the six of 0.1.0. The tool
learns what they need: NuGet and pub toolkits and packages, `.resw` texts, flat JSON texts spread over several
files, and items that land in a .NET project's folder or a Dart package.

### Added

- **winui's registry.** `registry/winui/` holds the base item (the theme's colours and the styles of a page in
  `Styles/Theme.xaml`, the accent in `AccentService`, the texts in both `Resources.resw` and the code that reads them)
  and the 24 base components for any WinUI 3 project on the Windows App SDK 2.7: the table, the toast and the empty
  state as controls of their own, the button, the card and the separator as dictionaries of their looks merged by
  `App.xaml`, and the 18 others as WinUI's own controls in the base's theme, which bring no file. The tool reads a
  toolkit that is a NuGet package (the version the `.csproj` or `Directory.Packages.props` asks for, NuGet ranges),
  checks and installs `packages.nuget`, merges `.resw` texts by name, and lands a NuGet item's files in the folder of
  the project file, named by its root namespace. `scripts/test-native-registry.sh winui` also shows a page of every
  component once in a WinUI 3 app written by hand; the CI job `registry winui` runs it on Windows
  ([registry/README.md](registry/README.md#installing-a-winui-component)).
- **egui's registry.** `registry/egui/` holds the base item (the palette, the accent's shades and egui's style, the
  icons, the translation code, and the widgets' shared pieces: a page's titles, the tones, a group of choices the
  arrows move through, type-to-find, reduced motion) and the 24 base components for eframe 0.38.0, one file each in
  `src/widgets/`, which `src/widgets.rs` declares and re-exports; the check box, the separator and the collapsible are
  egui's own widgets in the base's theme and bring no file. The theme takes egui's own `ThemePreference`, so the base
  works without the template's settings. `scripts/test-native-registry.sh egui` and the CI job `registry egui` check
  them ([registry/README.md](registry/README.md#installing-an-egui-component)).
- **avalonia's registry.** `registry/avalonia/` holds the base item (the Soft theme's colours and what every control
  shares in `Styles/Soft.axaml`, the icons, reduced motion, the window zoom, the texts in `Assets/i18n/en.json` and
  `fr.json` and the code that reads them) and the 24 base components for any Avalonia project from 12.1.4: the
  dialogs, the toast, the alert, the spinner, the empty state, the table, the radio group and the tooltip as controls
  of their own, twelve looks as style files of their own (`Styles/Button.axaml`, `Card.axaml`…) included by
  `App.axaml`, and the text field, the text area and the dropdown menu as Avalonia's own controls in the base's theme.
  The tool reads flat JSON translation files (`"common.on": "On"`) and a language spread over several files
  (`gallery.fr.json`), and a NuGet version that names an MSBuild property (`$(AvaloniaVersion)`).
  `scripts/test-native-registry.sh avalonia` also tests a window of every component in an Avalonia app written by
  hand; the CI job `registry avalonia` runs it ([registry/README.md](registry/README.md#installing-an-avalonia-component)).
- **flutter's registry.** `registry/flutter/` holds the base item (the Material 3 theme in `lib/theme/app_theme.dart`)
  and 25 components for any Flutter app on Dart 3.11: the confirm dialog, the toast, the alert, the empty state, the
  tooltip, the table and the keyboard selection that the tabs and the list share, each a widget with its test, and the
  16 others as Material's own widgets in the base's theme, which bring no file. The tool reads a toolkit that is an
  SDK `pubspec.yaml`'s `environment` asks for (ecosystem `pub`), and fills `{snake}`, the package a Dart file imports
  itself by, from `pubspec.yaml`'s `name`. `scripts/test-native-registry.sh flutter` adds every item to a project made
  by `flutter create` too; the CI job `registry flutter` runs it on Windows
  ([registry/README.md](registry/README.md#installing-a-flutter-component)).

### Fixed

- **`add` in a template's own project.** A component of a template whose JSON translation files name each
  component's keys (avalonia) took the whole file of its module: a `minimal` avalonia project that added the confirm
  dialog got every text of the Components page, and failed its translation check. It now gets the texts under the
  component's keys alone.

## [create-bodyshell 0.1.0] - 2026-12-10

The first release on npm.

### Added

#### The tool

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
- **Native components**: component markers, a native registry and its installer, described below.

#### Native components and the native registry

A native template's components now come one by one, like those of the web templates: into a project made by
create-bodyshell, and into any other project of the same toolkit. gpui-ce is the first.

- **Component markers.** `@bodyshell:if component:<name>` … `@bodyshell:end` marks what a component adds to shared
  files (its `mod` lines, its crates, its French texts). The block stays when the project keeps the component, through
  its module or one by one with `add`. `check` refuses a marker that names no component (item F1).
- **Declared packages.** `components.items.<name>.packages` declares a component's packages by ecosystem (Cargo crates
  today), and `check` compares them with its block of `Cargo.toml` (item E5).
- **Item format.** `schema/registry-item.native.schema.json` keeps shadcn's fields and adds `toolkit`, `packages`,
  `messages` and `register` ([registry/README.md](registry/README.md#native-registries)).
- **Registry.** For a manifest whose `components.registry` has `"format": "native"`, `registry` writes
  `registry/<stack>/`: the base item, an item and a page per component, read from the component blocks; `registry
  --check` compares them.
- **Installer.** In a project not made by create-bodyshell, `add <name|file|url>` checks the toolkit's version in
  `Cargo.lock`, installs the base item and the items needed first, then copies the files, adds the crates, merges the
  texts and inserts the registration lines, each of the component's blocks once and whole (a line of it found
  elsewhere in the file does not count), so that installing again changes nothing. It works everything
  out before writing (`--dry-run`), and has the codes `E_TOOLKIT_VERSION`, `E_TOOLKIT_MISSING`, `E_UNKNOWN_ITEM` and
  `E_INVALID_ITEM`. In a project made by create-bodyshell, an item's file or address is added by its name.
- **gpui-ce's registry.** `registry/gpui-ce/` holds the base item (theme, accent, translation code, the controls'
  shared state) and 30 components for `gpui_ce_kit` 0.3: the 24 base components, one file each in `src/controls/`;
  the five agent components (`conversation`, `composer`, `markdown`, `usage`, `provider-identity`) in `src/ai/`; and
  `agent-look`, which those five share. How to install them, from `cargo new` to the first build, is in
  [registry/README.md](registry/README.md#installing-a-gpui-ce-component).
- **zgx's registry.** `registry/zgx/` holds the base item (Zeron's themes and tokens, the words' catalog, motion,
  glass, and the pieces the components share) and zgx's 24 base components, in Luau, for any Rust app on zgx 0.1.
  `ui/ds/components.luau` gathers the base and the components installed; the spinner and the confirm dialog got files
  of their own. The tool reads a toolkit taken from git (its version in `Cargo.lock`) and texts kept by key in JSON
  files, which hold no marker: `messageKeys` lists each component's keys, and `add` merges them by key
  ([registry/README.md](registry/README.md#installing-a-zgx-component)). `scripts/test-native-registry.sh zgx` checks
  the scripts with zgx's lint and builds a page of every component headless in English and in French; the CI job
  `registry zgx` runs it.
- **pyside's registry.** `registry/pyside/` holds the base item (`ui.py`, the theme and its palettes, the translation
  code and its catalogues, the `AppStyle` module's `qmldir`, the `ThemedWindow` that dresses the controls) and the 24
  base components for PySide6 6.12, the check box and the progress bar now in a file of their own. The toolkit is a
  pip distribution locked in `uv.lock`; the items land in the project's own package (`src/{snake}/`), and their texts
  go into the TOML tables of both catalogues. How to install them, from `uv init`, is in
  [registry/README.md](registry/README.md#installing-a-pyside-component).
- **gpui's registry.** `registry/gpui/` holds the base item (the Fluent palette and the dress it lends
  gpui-component's controls, the accent, the translation code, the controls' shared state) and the 24 base components
  for `gpui-kit` 0.12, one file each in `src/controls/` (the confirm dialog now a function of its own). The palette and
  the accent read the template's settings and Windows' colour through `theme::set_source` and `accent::set_system`, so
  the base works without them. How to install them, from `cargo new`, is in
  [registry/README.md](registry/README.md#installing-a-gpui-component); `scripts/test-native-registry.sh gpui` and the
  CI job `registry gpui` check them.
- **Python packages.** `packages.pip` declares the Python packages a component's block adds to the dependencies of
  `pyproject.toml`; `check` compares them (item E5) and `add` installs them.
- **Tested.** `scripts/test-native-registry.sh gpui-ce|pyside` adds every item to a project made by create-bodyshell
  (`minimal`) and to one made by `cargo new` or `uv init`. Both must build without a warning and pass their tests, and
  adding the items again must change nothing. The CI jobs `registry gpui-ce` and `registry pyside` run it.
- **Fixed in `add` along the way:**
  - a translation file with component markers took every text of the component's modules: a `minimal` gpui-ce
    project got the agents pages' French texts, and failed its translation test. It now gets the component's texts
    alone;
  - in a project with no `.git` of its own inside another repository, `add` reported the files it changed but wrote
    none.
