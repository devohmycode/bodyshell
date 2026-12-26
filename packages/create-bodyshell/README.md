# create-bodyshell

Start a desktop, web or terminal app from a [Bodyshell](https://github.com/devohmycode/bodyshell) UI template, keeping only the components
of the profile you choose. Each project gets its own name, identifier and settings folder, so several apps made
from the same template live side by side.

```bash
npm create bodyshell@latest my-app -- --stack react --profile agent
# or
npx create-bodyshell my-app --stack vue --profile files
```

Without options, it asks for what is missing: the stack, the profile, the extra modules. Node.js 22 or newer.

## Stacks and profiles

| Stack | What it is | Profiles |
| --- | --- | --- |
| `vue` | Vue 3 + Vite, optional Tauri 2 desktop shell | `minimal`, `agent`, `files`, `full` |
| `react` | React 19 + Vite + Tailwind CSS 4, optional Electron shell | `minimal`, `agent`, `files`, `full` |
| `svelte` | Svelte 5 + Vite, optional Tauri 2 desktop shell | `minimal`, `full` |
| `solid` | SolidJS + Vite + Tailwind CSS 4, optional Tauri 2 desktop shell | `minimal`, `full` |
| `angular` | Angular + Tailwind CSS 4, optional Tauri 2 desktop shell | `minimal`, `full` |
| `avalonia` | Avalonia 12 + .NET 10 desktop app | `minimal`, `files`, `full` |
| `winui` | WinUI 3 + .NET 10 desktop app (Windows only) | `minimal`, `full` |
| `flutter` | Flutter app (Dart, Material 3) for Windows, macOS, Linux and the web | `minimal`, `full` |
| `pyside` | Qt Quick desktop app (Python, PySide6, uv) | `minimal`, `full` |
| `zgx` | zgx + Luau desktop app (Rust) | `minimal`, `full` |
| `gpui` | GPUI desktop app (Rust, the release on crates.io) | `minimal`, `full` |
| `slint` | Slint desktop app (Rust) | `minimal`, `full` |
| `gpui-ce` | GPUI Community Edition desktop app (Rust) | `minimal`, `agent`, `full` |
| `dioxus` | Dioxus desktop app (Rust, the system's web view) | `minimal`, `full` |
| `egui` | egui desktop app (Rust, immediate mode) | `minimal`, `full` |
| `ink` | Ink terminal app (TypeScript, Node.js 22.12+) | `minimal`, `agent`, `full` |
| `textual` | Textual terminal app (Python, uv) | `minimal`, `agent`, `full` |
| `ratatui` | Ratatui terminal app (Rust) | `minimal`, `agent`, `full` |
| `bubbletea` | Bubble Tea terminal app (Go) | `minimal`, `agent`, `full` |
| `terminalgui` | Terminal.Gui terminal app (C#, .NET 10) | `minimal`, `agent`, `full` |
| `opentui` | OpenTUI terminal app (TypeScript, Bun 1.3.14+) | `minimal`, `agent`, `full` |
| `tview` | tview terminal app (Go, widgets) | `minimal`, `agent`, `full` |
| `ftxui` | FTXUI terminal app (C++20, CMake) | `minimal`, `agent`, `full` |

- `minimal`: the shell, the appearance settings, English and French.
- `agent`: what an AI agent or chat app needs (prompt input, messages, tool calls, usage meters…).
- `files`: a file browser page.
- `full`: every module, the component gallery included.

`npx create-bodyshell list` shows every template with its profiles and modules; `--stack <stack>` narrows it.

## Choosing a stack

```bash
npx create-bodyshell recommend --needs desktop,agent-ui,rust   # the templates ranked for these needs
npx create-bodyshell recommend                                 # the needs it understands
```

`recommend` ranks the templates by how many of the needs they meet, the stable ones first among equals, says for
each what it meets and what it does not, and gives the command that creates the project, with the profile that keeps
the modules the needs ask for (`agent-ui` keeps `agents`, `files` keeps `files`). It also names the needs that no
template meets. The needs are where the app runs (`web`, `desktop`, `terminal`, `windows`, `macos`, `linux`,
`mobile`), how it is drawn (`no-webview`), what it holds (`agent-ui`, `files`, `app-agent`), how its components come
(`components`, `shadcn`), the language (`typescript`, `csharp`, `rust`, `go`, `python`) and `stable`, each with a few
other words for it (`tui`, `c#`, `chat`…).

What a need means is data, not code: [`needs.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/needs.json) tests each one against the templates' facets, modules
or components ([`schema/needs.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/needs.schema.json)), and `npm test` holds a table of needs and
the templates expected first.

## Options

| Option | |
| --- | --- |
| `-s, --stack <stack>` | the template |
| `-p, --profile <profile>` | a ready-made selection of modules (default: the template's own) |
| `--with <modules>` | extra modules, comma separated; the only way to a module the template keeps on request (`list` shows them) |
| `--without <modules>` | modules to leave out, comma separated |
| `--demo` | keep the component gallery for the kept modules |
| `-n, --name <name>` | display name (default: from the folder name) |
| `--id <id>` | app identifier (default: `com.example.<folder>`) |
| `--version <x.y.z>` | template release (default: the latest) |
| `--ref <ref>` | a branch, tag or commit instead of a release |
| `--repo <owner/name>` | template repository (default: `devohmycode/bodyshell`) |
| `--source <path>` | a local checkout of the repository instead of GitHub |
| `--registry <where>` | `add` outside a project made by create-bodyshell: the folder or address of the native registry whose items are named by name (default: the registry of `--stack`) |
| `--install` | install dependencies once created |
| `--dry-run` | creating a project, `add`: say what would be written (the files, the modules and why each is kept, the npm packages, for `add` the files that would need a merge), and write nothing |
| `--no-git` | do not create a git repository |
| `-y, --yes` | take the defaults instead of asking |
| `--title <text>` | `new`: the English name shown (default: from the name) |
| `--title-fr <text>` | `new`: the French one (default: the English one, to translate) |
| `--description <text>` | `new`: what it is for, the comment its file opens with |
| `--icon <icon>` | `new page`: its [Lucide](https://lucide.dev/icons/) icon in the navigation (default: `FileText`) |
| `--json` | one JSON object on standard output, the progress on standard error, no question (see [For agents](#for-agents-json-and-error-codes)) |

Examples:

```bash
npx create-bodyshell tool --stack react --profile minimal --with usage
npx create-bodyshell explorer --stack avalonia --profile files --version 1.0.0
npx create-bodyshell site --stack vue --profile files --without desktop   # browser only
```

## What it does

1. Downloads the template at a release (`<stack>-v<version>` tags) or a ref, as an archive, without git. A private
   repository needs `GITHUB_TOKEN` (or `GH_TOKEN`) in the environment, or a signed-in GitHub CLI; `GITHUB_API_URL`
   points it to GitHub Enterprise Server.
2. Keeps the files of the selected modules, and in the kept files removes the blocks marked for the others
   (`@bodyshell:if <modules>` … `@bodyshell:end`, in the file's own comment syntax), the npm packages, scripts and
   package fields only they use, and their keys and array items in JSON files.
3. Renames the template's identity (its name, identifier, storage keys, settings folder, project names) after the
   app's name.
4. Writes `bodyshell.json`, which records the template, its version, the profile, the modules and the commands that
   check the project, then creates a git repository with a first commit.

## Adding a module later

From the project folder, with your work committed:

```bash
npx create-bodyshell add usage
```

It generates the template at the project's version with and without the module, and applies the difference with
`git apply --3way`. Since the difference merges into the project's files, `add` does not start while tracked files
have changes not yet committed. Where the template's change meets one of yours on the same lines, the conflicts are
left in the files as usual and the patch is saved in the project.

## Adding a single component

`add` also takes components, one by one, when a whole module is more than the app needs:

```bash
npx create-bodyshell list --stack react --components   # the components and their modules
npx create-bodyshell add code-block prompt-input        # names as listed, an alias, or the file's own name (CodeBlock)
```

A component brings its file, the components and shared files it imports, the npm packages they use, and the
translation files as its module has them, so that its texts exist in English and in French. `bodyshell.json` lists
it under `components`; adding its module later folds it back into the module. A component the project already
has (a core one, or one of a kept module) is left alone.

What a native component adds to shared files sits in blocks marked by component, `@bodyshell:if component:<name>`
… `@bodyshell:end`: its registration lines (gpui-ce's `mod slider;` and `pub use slider::slider;` in
`src/controls.rs`), its crates in `Cargo.toml`, its French texts in `locales/fr.toml`. A block stays when the project keeps the component, through its module (a module keeps
all its components) or one by one with `add`, which generates the template with the component kept and applies the
difference like any other.

A native component declares the packages its block adds, by ecosystem, in `components.items.<name>.packages`: `cargo`,
`pip`, `nuget` and `npm` today, with room for `pub`. Each package has its name, its version and its features (for Cargo,
also `package` when the key differs from the crate's name, and `defaultFeatures: false`):

```json
"slider": {
  "files": ["src/controls/slider.rs"],
  "packages": { "cargo": [{ "name": "num-traits", "version": "0.2", "defaultFeatures": false, "features": ["std"] }] }
}
```

`check` compares the declared crates with those of the component's block in `Cargo.toml` (item E5): a crate declared
but absent, declared otherwise, or in the block without being declared fails it. Likewise for `pip`: a component's
block in the dependencies of `pyproject.toml`'s `[project]` holds one requirement a line (`"humanize>=4.12,<5",`),
declared with the specifier as its `version` and the extras as its `features`. For `nuget`, a component's block of a
`.csproj` holds its `<PackageReference Include="…" />` lines, and its block of `Directory.Packages.props` their
`<PackageVersion Include="…" Version="…" />` under central package management (or the reference holds its own
`Version`). For `npm`, `package.json` holds no comment, so no block: a component (and the base item, in
`components.registry.base.packages`) declares the packages its own files import, the toolkit's aside (and the base
item's, for a component), with as `version` the range `package.json`'s `dependencies` give them; `check` fails on a
package declared and not imported, imported and not declared, or declared with another range.

The React, Vue and Svelte templates find their components by reading `src/components/ui`; gpui-ce lists its 36
(`components.items`: the 24 base components, six more, the five agent components and the look they share), gpui, pyside,
slint and winui their 24 base components, flutter its 24 and the keyboard selection three of them share, and zgx and
avalonia their 24 (with `messageKeys`, the keys of their JSON translation files that hold a component's texts, since
a JSON file holds no marker: `add` brings those texts alone). dioxus lists its 24 base components and its 23 glass
components, and ratatui, the first terminal template to come one by one, its 12 base components, its 11 agent
components, the conversation's model they share and the demo; textual the same; terminalgui the same, with 14 base
components and `messageKeys` for the texts of its agent components; bubbletea its nine base components and the same
agent ones, with `messageKeys` and, for those drawn on Bubbles, the Go module they require (`packages.go`); ink the
same as ratatui, each component found by its file's imports, with its texts marked in the TypeScript catalogues and
the npm packages its files import (`packages.npm`: `package.json` holds no marker, so `check` compares them with
those imports); opentui the same as ink, on Bun; tview its 14 base components, each a tview primitive, and the
same agent ones, with `messageKeys`; ftxui its 12 base components and the same agent ones, each component's sources a
line of `cmake/Components.cmake` and its texts marked in the C++ catalogues; angular its 24 base components and the
rest of its controls and liquid glass, each a standalone component found by its file's imports, with its rules in
the base's style sheet and its texts in groups of the TypeScript catalogues, both marked.

solid finds its components by reading `src/components/ui`, as the React template does, and lists only the npm
packages each one's file imports (`packages.npm`), which its native registry publishes.

For a React, Vue or Svelte project not made by create-bodyshell, the same components install with shadcn, shadcn-vue
or shadcn-svelte: see
[the registry](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md).

### Native components in a project made otherwise

A Rust, Python, .NET, Dart, Go or Node project of the same toolkit takes the components of a native registry
([its format](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#native-registries)), with `add` run at its root. What it needs before the
first item (for gpui-ce: the toolkit named `gpui-kit` in `Cargo.toml`, a `Cargo.lock`, then the `mod` lines of the
base) is in [Installing a gpui-ce component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-gpui-ce-component); for gpui
(`gpui-kit` 0.12, its test support for the tests, a `Cargo.lock`, the `mod` lines of the base) in [Installing a gpui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-gpui-component); for pyside (a
project set up with uv, which locks PySide6 6.12 in `uv.lock`) in
[Installing a pyside component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-pyside-component); for slint
(Slint and slint-build at 1.19.1, a `build.rs`, the entry file), in [Installing a slint
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-slint-component); for zgx (its crates from git at the template's rev,
a `Cargo.lock`, `ui/.luaurc` naming `ds`), in [Installing a zgx component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-zgx-component);
for dioxus (Dioxus 0.7.10 with its desktop features, a `Cargo.lock`, the style sheets in the page's head), in
[Installing a dioxus component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-dioxus-component);
for winui (a WinUI 3 project on the Windows App SDK 2.7, `add` run in the folder of its `.csproj`, the theme merged
into `App.xaml`), in [Installing a winui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-winui-component); for
avalonia (an Avalonia project from 12.1.4, `add` run in the folder of its `.csproj`, the theme in `App.axaml` first),
in [Installing an avalonia
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-avalonia-component); for
flutter (a Flutter app on Dart 3.11, whose `pubspec.yaml` asks for it, the theme given to `MaterialApp`), in
[Installing a flutter component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-flutter-component);
for egui (eframe 0.38.0 exactly, a `Cargo.lock`, egui's harness for the tests), in [Installing an egui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-egui-component);
for ratatui (Ratatui 0.30 with crossterm, a `Cargo.lock`, the `mod` lines of the base), in [Installing a ratatui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-ratatui-component); for
terminalgui (a C# project on Terminal.Gui 2.6, `add` run in the folder of its `.csproj`, the palettes and texts
embedded), in [Installing a terminalgui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-terminalgui-component); for
textual (a project set up with uv, which locks Textual 8.2 in `uv.lock`, the themes and stylesheets given to the app),
in [Installing a textual
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-textual-component); for
bubbletea (a Go module whose `go.mod` requires Bubble Tea 2.2 or a later v2, then `go mod tidy` once the items are
in), in [Installing a bubbletea
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-bubbletea-component); for
ink (a Node package in TypeScript whose `package.json` asks for Ink 8, the registry named with `--stack ink`, the
theme, the symbols and the texts given through `UiContext`), in [Installing an ink
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-ink-component); for
opentui (a Bun package in TypeScript whose `package.json` asks for OpenTUI 0.9.13, the registry named with
`--stack opentui`, the theme, the symbols and the texts given through `UiContext`), in [Installing an opentui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-opentui-component); for
tview (a Go module whose `go.mod` requires tview 0.42, then `go mod tidy` once the items are in), in [Installing a
tview component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-tview-component);
for ftxui (a CMake project whose `CMakeLists.txt` fetches FTXUI 7, then `include(cmake/Components.cmake)` and
`use_components(<target>)`), in [Installing an ftxui
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-ftxui-component);
for solid (a Vite app in TypeScript whose `package.json` asks for SolidJS 1.9.20, with Tailwind CSS 4, the registry
named with `--stack solid`, the base's tokens imported by the app's stylesheet), in [Installing a solid
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-a-solid-component); for
angular (an Angular 22 app with Tailwind CSS 4, as `ng new` makes it, the registry named with `--stack angular`, the
theme imported in `src/styles.css`, the texts given in each component's `labels`), in [Installing an angular
component](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#installing-an-angular-component).

```bash
cargo add gpui_ce_kit@0.3.0 --rename gpui-kit                       # once, in a project that lacks the toolkit
```

Then, by name, file or address:

```bash
npx create-bodyshell add slider --stack gpui-ce                    # by name, from the registry on GitHub
npx create-bodyshell add slider --registry ../bodyshell/registry/gpui-ce    # from a folder (or an address)
npx create-bodyshell add ./slider.json https://example.com/r/stepper.json  # by file or address
```

`--stack` takes the registry on GitHub at the default branch, or at the release `--version` names, or at `--ref`.
With `--source <repository>` and no `--stack`, the registry is that of the one template written for the toolkit the
project's `Cargo.lock` (or `uv.lock`, `.csproj` or `go.mod`) names, in that clone. `add` then:

1. checks the toolkit's version in `Cargo.lock` (`uv.lock` for a pip toolkit; for a NuGet one, the version the
   `.csproj` or the `Directory.Packages.props` above it asks for; for a Go one, the version `go.mod` requires; for an
   npm one, the lowest version of the range `package.json` gives it) against the one the items accept
   (`E_TOOLKIT_VERSION` when it differs, `E_TOOLKIT_MISSING` when the project does not lock it);
2. installs the items they need first, the base item included (for gpui-ce: the theme, the accent, the translation
   code and the state the controls share, with the crates `serde`, `toml` and `log`);
3. copies the files, and stops before writing anything when one is there with other content (`E_EXISTS`);
4. adds the crates to `Cargo.toml`'s `[dependencies]` (the Python packages to the dependencies of `pyproject.toml`,
   the NuGet packages to the `.csproj`, their versions to `Directory.Packages.props` when it manages them, the Go
   modules to the requirements of `go.mod`, which `go mod tidy` then completes, the npm packages to the
   `dependencies` of `package.json`), leaving one the project already has as it is;
5. merges the texts into the translation files, without writing one twice (by English text, by TOML table when the
   file keys its texts, a JSON file, a `.resw` file or a TypeScript catalogue by key);
6. inserts the registration lines (`mod slider;`, `pub use slider::slider;`) after the line they follow in the
   template, each of the component's blocks once and whole, though some of its lines (a `}`, an attribute) are
   elsewhere in the file.

Running it again changes nothing. `--dry-run` says what would come; `--json` answers as for any `add`, with the
toolkit, the crates and the number of texts under `native` (and `"reinstall": true` when `package.json` gained a
package). A Node project takes native items when `--stack` or `--registry` names the registry, since a `package.json`
alone may be a web project's. In a project made by create-bodyshell, an item's file or
address is added by its name, as above: from the template at the project's version, through its markers.

## Making a page or a component

In a React or Vue project, `new` writes a page or a component the way the template writes its own:

```bash
npx create-bodyshell new page reports --title Reports --title-fr Rapports --icon ChartBar
npx create-bodyshell new component status-note --title "Status note" --title-fr "Note d'état" \
  --description "A short note on the state of a task"
```

A page gets its file (`src/pages/ReportsPage.tsx` or `.vue`), its route, its link in the sidebar (React) or the
navigation rail (Vue), and its name and opening text in `src/i18n/en.ts` and `fr.ts`; in Vue, its name also joins the
pages the appearance settings know (`PageId`, `PAGE_IDS`). A component gets its file in `src/components/ui`, its
texts in both languages (React passes them in `labels`, Vue reads them with `t()`), and a section in the component
gallery when the project has one. Each file opens with the comment that says what it is for (`--description`; without
it, a line to fill in). The output lists the files and what is left to do, such as a French text to translate.

`new` writes nothing unless it finds every line it needs: the templates mark where a page or a component goes
(`New pages above (create-bodyshell new page).` and the like). A project made before these lines, or one where they
were removed, gets an error that names the file; so does a name the project already uses. A page and a component made
this way pass `verify` as they are, and CI checks it on every React and Vue profile. For the other templates, the
project's `AGENTS.md` gives the steps.

## Checking a project

```bash
npx create-bodyshell verify          # the project's checks: types and build, translations
npx create-bodyshell verify --json   # the same as JSON, with the end of a failed check's output
```

From the project folder, once its dependencies are installed, `verify` runs the commands its template lists for the
project's modules, as `bodyshell.json` records them: `npm run build` and `npm run check:messages` for Vue, `npm run
build` and the Electron shell's types for React, `dotnet build` and the translation check for Avalonia, `cargo check`
and the translation check for zgx, `cargo test` for gpui, gpui-ce, dioxus, slint and ratatui, `npm run build` and `npm test` for ink, `uv run pytest`
for textual, `go build ./...` and `go test ./...` for bubbletea. It runs every one, even after a failure, and
fails when one does. CI runs the same ones on every profile.

A project that carries a `tokens.json` (see below) also has its colours checked: `verify` reads its theme files again
and works out the contrast of each text on what it stands on, in light and in dark. Below 3:1 fails; below 4.5:1 is
reported only. Where the template describes them, the edges of the controls are checked too (below 3:1 fails), and so
are the badges, as texts.

## Seeing a component

```bash
npx create-bodyshell show code-block --stack react   # what it is, how to get it, an example, its props, events, slots, texts
npx create-bodyshell show code-block --json          # the same as JSON, in a project made by create-bodyshell
```

In a project made by create-bodyshell, `show` takes the project's template at its version. The pages come from the
registries of the React and Vue templates (`registry/<stack>/docs/`); for another template, `show` gives what its
catalog says (description, files, the components it uses), and its README describes the rest.

## For assistants without a terminal: the MCP server

```json
{ "mcpServers": { "bodyshell": { "command": "npx", "args": ["-y", "create-bodyshell", "mcp"] } } }
```

`create-bodyshell mcp` serves the same commands over the Model Context Protocol (stdio), for Claude Desktop and the
assistants that open no terminal; add `"--source", "<path>"` to the arguments to read a local checkout. Each tool runs
the command line with `--json` and gives back its answer (in `structuredContent`, and as text):

| Tool | Does | Writes |
| --- | --- | --- |
| `list_stacks` | the templates, their facets, profiles and modules | no |
| `recommend` | the templates ranked for a list of needs | no |
| `list_components` | the components of a template | no |
| `show_component` | a component: API, examples, what it needs | no |
| `create` | creates a project; without `"write": true`, a preview (`--dry-run`) | in the client's roots only |
| `add` | adds modules or components to a project; without `"write": true`, a preview | in the client's roots only |

`create` and `add` write only inside the folders the client declares as roots (a relative folder is taken from the
first root), and refuse otherwise; the server installs no dependencies. Its resources are each template's manifest
(`bodyshell://stacks/<stack>/manifest`) and, from a local checkout, its notes for coding agents
(`bodyshell://stacks/<stack>/agents`) and the pages of the React and Vue components
(`bodyshell://components/<stack>/<component>`). A test drives the server with the client of the official MCP SDK.

## For agents: JSON and error codes

With `--json`, a command prints a single JSON object on standard output and its progress on standard error, and asks
no question: a missing option is an error, as with `--yes`. Each answer has its schema:

| Command | Answer |
| --- | --- |
| `recommend --needs <needs>` | [`recommend.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/recommend.schema.json): the templates ranked, what each meets and misses, the reason, the command; the needs no template meets; the vocabulary |
| `list` | [`list.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/list.schema.json): the templates, their facets, profiles with every module each keeps, modules, requirements, registry and releases |
| `list --stack <stack> --components` | [`components.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/components.schema.json) |
| `<folder> --stack <stack> …` | [`create.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/create.schema.json): the folder, the modules, the app's names, git, the commands to run next, the checks |
| `add <name…>` | [`add.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/add.schema.json): the modules and components added, those already there, the files changed |
| `show <component>` | [`show.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/show.schema.json) |
| `verify` | [`verify.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/verify.schema.json): every check, with the end of a failed one's output |
| `new page\|component <name>` | [`new.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/new.schema.json) |

A success has `"ok": true`. A failure exits with code 1 and prints `{ "ok": false, "error": { "code", "message",
"hint", "details" } }` ([`error.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/error.schema.json)); `details`, when there is one, holds what to
act on, such as the names that exist next to an unknown one. Without `--json`, the message, its code and the hint go to
standard error. The codes are stable (this table is written from `src/errors.ts` by `create-bodyshell docs`):

<!-- create-bodyshell docs: errors -->
| Code | When | What to do |
| --- | --- | --- |
| `E_USAGE` | an argument or option is missing, unknown or malformed | Run "npx create-bodyshell --help" for the commands and their options. |
| `E_NOT_EMPTY` | the folder to create exists and is not empty | Choose a new folder, or empty this one. |
| `E_UNKNOWN_STACK` | no template of that stack | "npx create-bodyshell list" lists the templates. |
| `E_UNKNOWN_PROFILE` | the template has no such profile | "npx create-bodyshell list --stack <stack>" lists the profiles of a template. |
| `E_UNKNOWN_MODULE` | the template has no such module (for `add`: no such module or component) | "npx create-bodyshell list --stack <stack>" lists the modules of a template. |
| `E_UNKNOWN_COMPONENT` | the template has no such component | "npx create-bodyshell list --stack <stack> --components" lists the components of a template. |
| `E_UNKNOWN_NEED` | `recommend`: a need it does not understand | "npx create-bodyshell recommend" alone describes the needs it understands. |
| `E_INVALID_SELECTION` | `--without` leaves out a required module, or one that a kept module needs | Keep the modules that the others need, and every required one. |
| `E_UNKNOWN_VERSION` | no such release of the template | Choose a released version, or give a branch, tag or commit with --ref. |
| `E_NOT_A_PROJECT` | no readable `bodyshell.json` in the current folder | Run the command at the root of a project made by create-bodyshell, where bodyshell.json is. |
| `E_DIRTY_TREE` | `add`: tracked files have changes not yet committed | Commit or stash the changes first: "add" merges the template's code into the project. |
| `E_CONFLICT` | `add`: the template's change meets the project's on the same lines; the patch is saved in the project | Resolve the conflicts in the files git lists, then delete the saved patch. |
| `E_UNSUPPORTED` | `new`: not a React or Vue project | Follow the recipes of the project's AGENTS.md instead. |
| `E_EXISTS` | `new`: the name is taken (a file, a route, a section of texts); `add`: a file of a native item is in the project with other content | Choose another name. |
| `E_MISSING_ANCHOR` | `new`: a file, or a marked line, that it writes to is missing | Follow the recipe of the project's AGENTS.md instead. |
| `E_UNKNOWN_ITEM` | `add`: no native registry item at that name, file or address | Check the name against the registry's registry.json, or the file or address. |
| `E_INVALID_ITEM` | `add`: the file is not a native registry item, or writes outside the project | Take the item from a registry that create-bodyshell wrote (registry/<stack>/). |
| `E_TOOLKIT_MISSING` | `add`: the project does not name the toolkit a native item is written for (in its Cargo.lock, uv.lock, .csproj, pubspec.yaml, go.mod or package.json), or has no such file | Run "add" at the root of the project, and give it the toolkit as its ecosystem does (a Rust crate: build once, so that Cargo.lock names it). |
| `E_TOOLKIT_VERSION` | `add`: the project locks or asks for a version of the toolkit that the native item does not accept | Move the project to the version the item is written for, or take the items of a release written for its version. |
| `E_CHECK_FAILED` | `verify`: a check failed (the answer also has the steps) | Read the output of the failed checks (steps[].output with --json), fix the project and run verify again. |
| `E_AUTH` | GitHub refused: a private repository needs a token | A private repository needs GITHUB_TOKEN (or GH_TOKEN) in the environment, or "gh auth login". |
| `E_RATE_LIMIT` | GitHub's rate limit is reached | Wait for the limit to reset, or set GITHUB_TOKEN, which raises it. |
| `E_NOT_FOUND` | GitHub has no such branch, tag, commit or path | Check --repo, --ref and --version. |
| `E_NETWORK` | GitHub could not be reached, or failed on its side | Check the connection and try again, or use a local checkout of the repository with --source <path>. |
| `E_TEMPLATE` | the template itself is wrong (manifest, components, markers) | The template itself is wrong: report it to its authors, with the message. |
| `E_INTERNAL` | a bug of create-bodyshell | This is a bug of create-bodyshell: report it, with the command that led to it. |
<!-- /create-bodyshell docs: errors -->

`npm test` checks every answer against its schema and provokes every code, GitHub's through a server that stands in
for its API. The commands for template authors (`check`, `registry`, `tokens`) write text.

## For template authors

Each template has an `bodyshell.template.json` next to its sources: modules (the files, npm packages, scripts,
package fields, JSON keys and JSON array items each one owns), profiles, identity tokens, requirements, next steps and
the commands that check a project once installed (`verify`, conditional by module like `next`). Its format is
described by [`schema/bodyshell.template.schema.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/schema/bodyshell.template.schema.json).

```bash
npx create-bodyshell check --source <repository>                 # every profile of every template
npx create-bodyshell check --source <repository> --stack vue --out out/   # keep the generated projects
```

`check` holds each template to the checklist of [`docs/template-checklist.md`](https://github.com/devohmycode/bodyshell/blob/main/docs/template-checklist.md), as
far as files can tell, and names each item it finds missing by its number: `✗ E2 …` fails, `! J1 …` is a note. It
generates every profile and reports a file rule, JSON key or array item, npm package, script or package field that
matches nothing, a marker that names an unknown module, and a marker left in a generated project; it wants the
manifest's title, description, requirements, `core` module, `minimal` and `full` profiles, install and next steps, a
removable gallery, the identity's name tokens, the README's sections, the licence and the notices, the rows of the
two READMEs' tables, the facets, and for a stable template its checks, tokens and notes for coding agents. It also
reads each template's components (an import that points nowhere, two files that make the same name, a component
without a description or with one cut short). Adding a stack is done when `check` names nothing for it and the items
checked by hand hold.

A windowed template (one whose `facets.rendering` is not only `terminal`) offers the 24 base components of
[`docs/gui-components.md`](https://github.com/devohmycode/bodyshell/blob/main/docs/gui-components.md) under the same names. `check` wants each one declared, by its
name or by an alias in `components.items.<name>.aliases` (`"checkbox-control": { "aliases": ["checkbox"] }`), and
shown in the files of `components.examples` between `@bodyshell-example <name>` and `@bodyshell-example-end`, under
the component's name. Item L8 fails the check (`✗ L8 …`) and names the ones a template lacks, then the declared ones
without an example. The names are data, not code: [`base-components.json`](https://github.com/devohmycode/bodyshell/blob/main/packages/create-bodyshell/base-components.json), whose `missing`
says what a gap is: `error` (`✗`) now that every windowed template has them; `note` (`!`) would let a template that
catches up pass.

The manifest's `facets` say what tells the stack apart from the others, for a person or an agent choosing one: where
it runs (`web`, `windows`, `macos`, `linux`), what its code is written in, what draws it (`browser`, `webview`,
`native`, `terminal`), the desktop shell of a web template (`tauri`, `electron` or none), its maturity, and two or three
lines for and against it. `list --json` gives them, next to whether components come one by one and the registry,
which come from `components` and are not written twice. `check` wants the facets, and a `stable` template has its
checks (`verify`), its colours' contract (`tokens`) and its notes for coding agents; until then it is `experimental`.

```bash
npx create-bodyshell docs --source <repository>           # writes the generated tables of the documentation
npx create-bodyshell docs --source <repository> --check   # fails when one no longer matches (CI)
```

`docs` writes, between their marker lines, the root README's table of stacks (from the facets), this README's table
of error codes (from `src/errors.ts`), and the tables of the `bodyshell` skill (`skills/bodyshell/references/`): the
needs `recommend` understands, the stacks and what speaks for and against each, the profiles and their modules,
what each template needs and checks with, the components one by one, and the error codes.

Every project also gets notes for coding agents. A template keeps them as `AGENTS.project.md` and `CLAUDE.project.md`
(one line, `@AGENTS.md`), so that agents working on the template itself do not take them for theirs; its manifest
renames them `AGENTS.md` and `CLAUDE.md` (`identity.renames`) and lists `AGENTS.project.md` among the identity's files,
so that the notes carry the app's name. They hold the commands, where things are, the rules (texts in both
languages, colours from the tokens, `verify` before a change is done) and links to the README's recipes, with
module markers for the parts of a module. `check` wants both files in every generated profile, AGENTS.md under 150
lines and without a word of the template's identity left; it notes a template that has none.

The manifest's `components` section says where a template's components are: a folder whose files are each a
component (`dir` and `pattern`, with import `aliases`), components listed by hand with their files (`items`), the
translation files a component takes along (`messages`), and how they are published (`registry`: shadcn's format
for React, Vue and Svelte, Bodyshell's native format for angular, avalonia, bubbletea, dioxus, egui, flutter, ftxui,
gpui, gpui-ce, ink, opentui, pyside, ratatui, slint, solid, terminalgui, textual, tview, winui and zgx).
A component's description, which `list --components` shows and the registry publishes, is the comment its file opens
with (in a `.vue` or `.svelte` file, the comment that opens its `<script>`); its first sentence ends within 200
characters.

```bash
npx create-bodyshell registry --source <repository>            # writes every folder of registry/
npx create-bodyshell registry --source <repository> --check    # fails when they no longer match the templates
scripts/test-registry.sh react                                # installs every item into a new shadcn project
```

`registry` also reads each component's API from its source (its props with their types, defaults and comments, the
types it exports, its texts, and for Vue its events, slots and v-models) and writes it into the item (`meta.api`) and
into a page per component (`docs/<name>.md`). It reads the sources with @babel/parser, a development dependency of
this package: run it from this folder after `npm install`.

A native template publishes its components in Bodyshell's own format (`"format": "native"`, described in
[the registry README](https://github.com/devohmycode/bodyshell/blob/main/registry/README.md#native-registries)). Its `components.registry` names the toolkit's crate and the
versions the items accept (`toolkit`, which the template's `Cargo.toml` must ask for), and the base item every other
item needs (`base`: its files, such as the theme and the translation files, and its packages):

```json
"registry": {
  "format": "native",
  "name": "bodyshell-gpui-ce",
  "toolkit": { "crate": "gpui_ce_kit", "version": "0.3.0" },
  "base": { "files": ["src/theme.rs", "src/i18n.rs", "locales/fr.toml"] }
}
```

`registry` then writes `registry/<stack>/<name>.json` for the base item and each component, a page per item
(`docs/<name>.md`) and `registry.json`. An item takes its component's own files, and the lines its blocks
(`@bodyshell:if component:<name>`) add beyond those of the components it needs: in a translation file they become its
`messages`, in `Cargo.toml` they must be the crates it declares, elsewhere they become `register` insertions, each
after the line that precedes it.

Each page also shows the component at work, taken from the gallery. The manifest's `components.examples` names the
files that show the components (globs), and in them a block between two marker lines, in the file's own comment
syntax, is an example of the components its first line names:

```tsx
{/* @bodyshell-example button */}
<Row>
  <Button>Save</Button>
  <Button variant="outline">Cancel</Button>
</Row>
{/* @bodyshell-example-end */}
```

Blocks may nest, and a generated project drops their marker lines like the module markers. Once a manifest names its
gallery, `check` wants an example for each component and refuses one that names an unknown component. As the gallery
builds with every profile that keeps it, the examples always compile.

Commit the registry with the template change that alters it; CI runs both checks.

The manifest's `tokens` says where the theme's colours are (`format`: CSS custom properties, XAML resources, JSON
themes, Rust palette functions or Dart constants; the file; the light and dark rule, dictionary, function or
constant), what each colour is for
(`roles`), which of them are the names every template shares (`common`: background, surface, text, text-muted, accent,
success, warning, danger, border) and which text stands on which background (`pairs`). Three optional keys add what is
not a text on a background:

- `edges`: the edge of a control, what the control stands on, and the control's fill when the edge is drawn over one:
  `["field_edge", "window_bg", "field_bg"]`. An edge fails below 3:1.
- `badges`: the ink of a badge and what the badge stands on, `["danger", "card_bg"]`, for badges written in a colour
  over a wash of the same colour. A badge is judged as a text.
- `wash`: how much of its ink a badge has behind its text (0.16). `badges` needs it.

```bash
npx create-bodyshell tokens --source <repository>            # writes each template's tokens.json and docs/tokens.md
npx create-bodyshell tokens --source <repository> --check    # fails when they no longer match the themes
```

`tokens.json` follows the Design Tokens Community Group format: each colour's light value in `$value`, its dark value
and the lines where both are written under `$extensions`. `docs/tokens.md` shows the same with the contrast of each
pair, edge and badge. One below 3:1 in the template itself fails the command. Both files ship with every project.

## Licence

MIT. The templates carry their own licences and third-party notices.
