# Creating a project

```bash
npx create-bodyshell my-app --stack react --profile agent --json
npx create-bodyshell my-app --stack vue --profile files --without desktop --json   # browser only
npx create-bodyshell my-app --stack gpui-ce --profile minimal --with gallery --json
```

With `--json` the command asks nothing: a missing folder or stack is an error. The answer
(`schema/create.schema.json` of the tool) gives the `folder`, the `modules` kept, the app's `names`, whether `git`
made a first commit, the `requirements` of the machine, the commands to run `next` in the folder (the install
first), and the `verify` checks.

Then, in the project's folder:

1. Run the commands of `next`, in order (the install command first).
2. Run `npx create-bodyshell verify --json`: every check must pass before any change.
3. Read the project's `AGENTS.md`.

## Options

- `--profile <profile>`: a ready-made selection of modules (below); without it, the template's default.
- `--with <modules>`, `--without <modules>`: more or fewer modules, comma separated. A module brings those it needs;
  leaving out a required one, or one a kept module needs, fails with `E_INVALID_SELECTION`.
- `--name <name>`: the display name (default: from the folder); `--id <id>`: the reverse-domain identifier.
- `--version <x.y.z>`: a release of the template; `--ref <ref>`: a branch, tag or commit instead.
- `--source <path>`: a local checkout of the Bodyshell repository instead of GitHub (offline, or a private copy).
- `--no-git`: no repository; `--install`: run the install command too.
- `--dry-run`: write nothing, and answer with what would be written: `paths` (every file), `leftOut`, `why` each
  module is kept, the npm `packages`. With `add`, the `files` it would change, the `conflicts` (files it would need
  to merge) and the `uncommitted` changes it would refuse. Use it to show the person the plan before doing it.

A private repository needs `GITHUB_TOKEN` (or `GH_TOKEN`) in the environment, or a signed-in GitHub CLI.

## Profiles

<!-- create-bodyshell docs: profiles -->
| Stack | Profile | Modules it keeps |
| --- | --- | --- |
| `angular` | `minimal` (default) | core, desktop |
| `angular` | `full` | core, desktop, controls, glass, gallery |
| `flutter` | `minimal` (default) | core |
| `flutter` | `full` | core, gallery |
| `react` | `minimal` | core, desktop |
| `react` | `agent` (default) | core, desktop, controls, agents, usage |
| `react` | `files` | core, desktop, files |
| `react` | `full` | core, desktop, controls, agents, usage, files, media, generate, editor, glass, styles, gallery |
| `solid` | `minimal` (default) | core, desktop |
| `solid` | `full` | core, desktop, controls, glass, gallery |
| `svelte` | `minimal` (default) | core, desktop |
| `svelte` | `full` | core, desktop, controls, glass, gallery |
| `vue` | `minimal` | core, desktop |
| `vue` | `agent` (default) | core, desktop, controls, agents, usage |
| `vue` | `files` | core, desktop, files |
| `vue` | `full` | core, desktop, controls, agents, usage, files, media, generate, editor, glass, styles, gallery |
| `avalonia` | `minimal` | core |
| `avalonia` | `files` (default) | core, files |
| `avalonia` | `full` | core, files, gallery |
| `dioxus` | `minimal` (default) | core |
| `dioxus` | `full` | core, glass, gallery |
| `egui` | `minimal` (default) | core |
| `egui` | `full` | core, gallery |
| `gpui` | `minimal` (default) | core |
| `gpui` | `full` | core, gallery |
| `gpui-ce` | `minimal` | core |
| `gpui-ce` | `agent` (default) | core, agents |
| `gpui-ce` | `full` | core, agents, gallery |
| `pyside` | `minimal` (default) | core |
| `pyside` | `full` | core, gallery |
| `slint` | `minimal` (default) | core |
| `slint` | `full` | core, gallery |
| `winui` | `minimal` (default) | core |
| `winui` | `full` | core, gallery |
| `zgx` | `minimal` (default) | core |
| `zgx` | `full` | core, gallery |
| `bubbletea` | `minimal` (default) | core |
| `bubbletea` | `agent` | core, agents |
| `bubbletea` | `full` | core, agents, gallery |
| `ftxui` | `minimal` (default) | core |
| `ftxui` | `agent` | core, agents |
| `ftxui` | `full` | core, gallery, agents |
| `ink` | `minimal` (default) | core |
| `ink` | `agent` | core, agents |
| `ink` | `full` | core, agents, gallery |
| `opentui` | `minimal` (default) | core |
| `opentui` | `agent` | core, agents |
| `opentui` | `full` | core, agents, gallery |
| `ratatui` | `minimal` (default) | core |
| `ratatui` | `agent` | core, agents |
| `ratatui` | `full` | core, gallery, agents |
| `terminalgui` | `minimal` (default) | core |
| `terminalgui` | `agent` | core, agents |
| `terminalgui` | `full` | core, agents, gallery |
| `textual` | `minimal` (default) | core |
| `textual` | `agent` | core, agents |
| `textual` | `full` | core, agents, gallery |
| `tview` | `minimal` (default) | core |
| `tview` | `agent` | core, agents |
| `tview` | `full` | core, agents, gallery |
<!-- /create-bodyshell docs: profiles -->

## What each template needs, installs with and checks with

<!-- create-bodyshell docs: commands -->
| Stack | Needs on the machine | Install | `verify` runs |
| --- | --- | --- | --- |
| `angular` | Node.js 22.22.3, 24.15 or 26, or newer; Rust and the Tauri 2 prerequisites for the desktop shell (with desktop) | `npm install` | npm run build; npm run check:messages; npm run test:components (with gallery) |
| `flutter` | Flutter 3.41.6 or newer, which brings Dart 3.11.4; On Windows, Visual Studio 2022 or its Build Tools with the "Desktop development with C++" workload; On Linux, clang, CMake, Ninja, pkg-config and the GTK 3 development files (not tried); On macOS, Xcode (not tried) | `flutter pub get` | flutter gen-l10n; flutter analyze; flutter test |
| `react` | Node.js 22.12 or newer | `npm install` | npm run build; npm run lint; npx tsc -p electron (with desktop); npm run test:components (with gallery) |
| `solid` | Node.js 22.12 or newer; Rust and the Tauri 2 prerequisites for the desktop shell (with desktop) | `npm install` | npm run build; npm run lint; npm run check:messages; npm run test:components (with gallery) |
| `svelte` | Node.js 22.12 or newer; Rust and the Tauri 2 prerequisites for the desktop shell (with desktop) | `npm install` | npm run build; npm run lint; npm run check:messages |
| `vue` | Node.js 22.12 or newer; Rust and the Tauri 2 prerequisites for the desktop shell (with desktop) | `npm install` | npm run build; npm run lint; npm run check:messages; npm run test:components (with gallery) |
| `avalonia` | The .NET 10 SDK; Node.js 22 or newer, for the translation check that "npx create-bodyshell verify" runs | `dotnet restore` | dotnet build; dotnet test --no-build; node scripts/check-messages.mjs |
| `dioxus` | Rust stable (1.88 or newer); On Windows, the Visual Studio C++ build tools and the WebView2 runtime (part of Windows 11); On Linux, the WebKitGTK 4.1, GTK 3 and xdo development packages (libwebkit2gtk-4.1-dev, libgtk-3-dev, libxdo-dev) | `cargo fetch` | cargo test |
| `egui` | Rust stable (1.95 or newer); On Windows, the Visual Studio C++ build tools; On Linux, the packages eframe asks for (libxcb-render0-dev, libxcb-shape0-dev, libxcb-xfixes0-dev, libxkbcommon-dev, libssl-dev) and a Vulkan or OpenGL driver (not tried) | `cargo fetch` | cargo test |
| `gpui` | Rust stable (1.100 or newer); On Windows, the Visual Studio C++ build tools; On Linux, libxkbcommon-dev, libxkbcommon-x11-dev and a Vulkan driver | `cargo fetch` | cargo test |
| `gpui-ce` | Rust stable (1.95 or newer); On Windows, the Visual Studio C++ build tools; On Linux, libxkbcommon-dev, libxkbcommon-x11-dev and a Vulkan driver | `cargo fetch` | cargo test |
| `pyside` | uv (0.13 or newer), which brings Python 3.12 or newer when the machine has none; On Linux, the system libraries Qt loads (libEGL, libGL, libxkbcommon, fontconfig, D-Bus; libxcb-cursor0 for an X11 session) | `uv sync` | uv run pytest |
| `slint` | Rust stable (1.95 or newer); On Windows, the Visual Studio C++ build tools; On Linux, X11 or Wayland with an OpenGL driver (not tried) | `cargo fetch` | cargo test |
| `winui` | The .NET 10 SDK, on Windows; Windows 10 1809 or newer to run the app (Mica and Mica Alt need Windows 11) | `dotnet restore` | dotnet build; node scripts/check-messages.mjs |
| `zgx` | Rust stable (1.85 or newer) and git; On Windows, the Visual Studio C++ build tools; Node.js 22 or newer, for the translation check that "npx create-bodyshell verify" runs | `cargo fetch` | cargo check; node scripts/check-messages.mjs |
| `bubbletea` | Go 1.26 or newer; A terminal of 60 × 20 cells or more | `go mod download` | go build ./...; go test ./... |
| `ftxui` | CMake 3.25 or newer; A C++20 compiler: Visual Studio 2022, GCC 13 or Clang 17, or newer; The network at the first configure, which downloads FTXUI and doctest | `cmake -S . -B build` | cmake -S . -B build; cmake --build build --config Release --parallel 4; ctest --test-dir build -C Release --output-on-failure |
| `ink` | Node.js 22.12 or newer | `npm install` | npm run build; npm test |
| `opentui` | Bun 1.3.14 or newer (1.4 or newer on Windows arm64) | `bun install` | bun run typecheck; bun test |
| `ratatui` | Rust stable (1.88 or newer) | `cargo fetch` | cargo test |
| `terminalgui` | The .NET 10 SDK | `dotnet restore` | dotnet build; dotnet test --no-build |
| `textual` | uv (0.13 or newer), which brings Python 3.12 or newer when the machine has none | `uv sync` | uv run pytest |
| `tview` | Go 1.26 or newer; A terminal of 60 × 20 cells or more | `go mod download` | go build ./...; go test ./... |
<!-- /create-bodyshell docs: commands -->

## Later: modules

```bash
npx create-bodyshell add usage --json     # in the project, with its work committed
```

`add` generates the template at the project's version with and without the module, and merges the difference into
the project. A conflict fails with `E_CONFLICT`: the patch is saved in the project, the conflicts are in the files
(`git status`). When the answer says `reinstall`, run the install command again; then run `verify`.
