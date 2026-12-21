# Choosing a stack

```bash
npx create-bodyshell recommend --needs desktop,agent-ui,rust --json
npx create-bodyshell recommend --json          # the needs it understands, in "vocabulary"
```

The answer ranks every template that meets at least one need: the most needs met first, the stable templates
first among equals, then by name. Each entry of `ranking` has `covers` and `misses` (need ids), a `reason`, and a
`command` that creates the project with the profile that keeps the modules the needs ask for. `uncovered` lists the
needs that no template meets.

- Turn what the person asked for into needs from the table below; a word the command does not know fails with
  `E_UNKNOWN_NEED` and the list of needs.
- Take the first entry when it alone has the best score. When several tie, or when a need is uncovered, tell the
  person what each choice gives and lets go of, and ask.
- Prefer a `stable` template to an `experimental` one when both fit.

## The needs

<!-- create-bodyshell docs: needs -->
| Need | A template that meets it | Other words |
| --- | --- | --- |
| `web` | runs in a browser | `browser`, `website` |
| `desktop` | a desktop app in a window of its own | `gui`, `window` |
| `terminal` | an interface in the terminal | `tui`, `console`, `cli` |
| `windows` | runs on Windows | — |
| `macos` | runs on macOS | `mac`, `osx` |
| `linux` | runs on Linux | — |
| `mobile` | runs on phones | `android`, `ios`, `phone` |
| `no-webview` | drawn without a web engine | `native`, `no-web-engine` |
| `agent-ui` | ready-made AI agent components | `agent`, `agents`, `ai`, `chat` |
| `app-agent` | the person's AI agent changes the running app, through the app's own MCP server | `mcp`, `live-agent` |
| `files` | a file browser page | `file-browser`, `explorer` |
| `shadcn` | its components install in a shadcn, shadcn-vue or shadcn-svelte project too | `shadcn-vue`, `shadcn-svelte`, `registry` |
| `components` | components that come one by one | `one-by-one`, `single-components` |
| `stable` | a stable template | — |
| `typescript` | code in TypeScript | `ts`, `javascript`, `js`, `node` |
| `csharp` | code in C# | `c#`, `dotnet`, `.net` |
| `rust` | code in Rust | — |
| `go` | code in Go | `golang` |
| `python` | code in Python | `py` |
| `dart` | code in Dart | — |
| `cpp` | code in C++ | `c++`, `cxx` |
<!-- /create-bodyshell docs: needs -->

## The stacks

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

## For and against

<!-- create-bodyshell docs: pros-and-cons -->
- `angular`. For: Angular's standalone components and signals, without zone.js; components on the Angular CDK. The Solid template's OKLCH themes with Tailwind CSS 4, in a browser or in Tauri. Against: A first load of about 570 kB before compression in the full profile (main bundle and styles); no components for AI agents. The desktop shell needs Rust and Tauri's prerequisites to build.
- `flutter`. For: One Dart code base for Windows, macOS, Linux and the web, drawn by Flutter's own engine. Material 3 components in a colour scheme drawn from one accent colour, with widget tests that drive them by mouse and by keyboard. No plugin: nothing to link on Windows, and no Developer Mode needed to build. Against: Built and tested in CI for Windows and the web; its macOS and Linux folders were never built. Its colour contract (tokens.json) is the scheme of the default accent: Material computes any other accent while the app runs, so only a test of the project checks its contrast. The title bar is the system's.
- `react`. For: A large set of components on Base UI and Tailwind CSS 4, the AI agent ones included, also installable in any shadcn project. OKLCH themes, and an Electron shell with Windows 11's Mica and Acrylic materials. Against: Electron ships Chromium: large installers, more memory. The window materials show only on Windows 11 22H2 or newer.
- `solid`. For: SolidJS's fine-grained reactivity, components on Kobalte. The React template's OKLCH themes with Tailwind CSS 4, in a browser or in Tauri. Against: The fewest components of the web templates, and none for AI agents. Its registry installs with create-bodyshell, not with a shadcn-style CLI. The desktop shell needs Rust and Tauri's prerequisites to build.
- `svelte`. For: Svelte 5 and its runes: little code, small bundles. The Vue template's look with an accent colour, its components one by one, in a browser or in Tauri, also installable in any shadcn-svelte project. Against: Fewer components than the Vue and React templates, and none for AI agents. The desktop shell needs Rust and Tauri's prerequisites to build.
- `vue`. For: A large set of components, the AI agent ones included, also installable in any shadcn-vue project. Runs in a browser, or as a light desktop app in the system's web view through Tauri. A file browser module that works in Chromium browsers and on the desktop. Against: The desktop shell needs Rust and Tauri's prerequisites to build. The system's web view differs between Windows, macOS and Linux: try the app on each.
- `avalonia`. For: A native desktop app in C# and .NET 10 on Windows, macOS and Linux, without a web engine. Soft or Material You theme, live appearance settings and a file browser module. Against: No web build. The components it writes itself (dialogs, toast, alert, spinner, empty state, table) belong to the gallery module: a project without it adds them one by one.
- `dioxus`. For: Rust throughout, components in rsx!, built with plain cargo. The system's web view keeps the app small; the Vue template's CSS tokens. Against: Run on Windows 11 only; built and tested in CI on Windows and macOS, without a window. Linux is untested. Needs the system's web view: WebView2 on Windows, WebKitGTK on Linux.
- `egui`. For: Rust and egui's immediate mode: the interface is plain code, drawn again at each frame, with no state to keep in step. The whole app is driven in cargo test without a window (egui_kittest): mouse, keyboard and the names assistive technology reads. Against: Built and tested in CI on Windows and macOS, without a window; Linux is untried. A solid window, with no material (Mica, Acrylic) and no veil; egui's own fonts rather than the system's.
- `gpui`. For: Rust and the GPU-drawn GPUI, as published on crates.io. A Fluent palette over Windows 11's materials, and theme folders. Against: Needs a recent Rust; the materials show on Windows 11 only, the window is solid elsewhere. Its 24 base components come with every project of the template; one by one, they install only into a gpui-kit 0.12 project, from a registry in Bodyshell's own format.
- `gpui-ce`. For: Blur inside the window: a glass look in neutral greys, desktop-anchored Mica/Mica Alt, GPU gradient themes, and a library of built-in themes (Verre teinté, Vice City, Nord, Catppuccin, Rosé Pine, Dracula, Gruvbox, Solarized, Tokyo Night, Everforest, Kanagawa, One, Ayu, GitHub, Night Owl, Nightfox, Oxocarbon). A user layer that an AI agent can change through the app's MCP server, and AI agent pages in the agent profile. Against: A community edition of GPUI, with a smaller ecosystem than GPUI's. Its 24 base components come with every project of the template; one by one, they and its agent components install only into a gpui_ce_kit 0.3 project, from a registry in Bodyshell's own format.
- `pyside`. For: The interface in QML with Qt Quick's own controls, the logic in Python: nothing to compile, set up with uv. One palette file per mode dresses every control; tested without a screen with pytest. Against: Built and tested in CI on Windows, Linux and macOS, without a screen. Qt for Python is under the LGPL-3.0, which asks things of an app that ships it. The system's title bar and a plain window: no Mica, Acrylic or veil.
- `slint`. For: A declarative .slint interface over Rust, built into a small native app. A Fluent palette over Windows 11's materials, both languages bundled in. Against: Run on Windows 11 only; built and tested in CI on Windows and macOS, without a window. Linux is untried. Whoever distributes the app chooses Slint's licence: GPL 3, royalty-free with conditions, or paid.
- `winui`. For: Windows' own controls and Fluent design, in a Mica, Mica Alt or Acrylic window. An unpackaged .NET 10 app: no MSIX to sign or install. Against: Windows only. Its colours are WinUI's own, written out in Styles/Theme.xaml: WinUI's controls keep copies of their own, so a colour changed there does not reach all of them.
- `zgx`. For: The interface in Luau, reloaded live while the app runs. Zeron's design system in a frosted glass window. Against: Run on Windows 11 only; compiled in CI (`cargo check`) on Windows and macOS. Linux is untried. zgx is young and pinned to a commit; no build checks the Luau, only zgx's own lint and tests, which verify does not run.
- `bubbletea`. For: A terminal app in Go: one executable, no runtime to install, quick to build. Bubble Tea's model and messages make every page testable with go test, without a terminal. An agent profile: a page to talk with an AI agent, with streaming, tool calls, approvals, plans and diffs, played by a demo. Against: A terminal interface: text cells, no images; colours depend on the terminal (256 or 16 colours, NO_COLOR). Its components draw lines for your own Bubble Tea model to lay out; one by one, they install only into a Bubble Tea 2 project, from a registry in Bodyshell's own format.
- `ftxui`. For: A terminal app in C++20 on FTXUI: one small executable; CMake fetches FTXUI by itself, with no package manager and no system library. Colour fallbacks down to NO_COLOR; the interface is tested on FTXUI's screen in memory, run by CTest. Warnings are errors in the app's own code, with MSVC, GCC and Clang. Against: Built and tested in CI with GCC and Clang on Linux, MSVC on Windows and Apple Clang on macOS. A terminal interface: text in the terminal's cells, no window of its own. The first configure needs the network and builds FTXUI from source. Its base components come with every project of the template; one by one, they and its agent components install only into a CMake project that fetches FTXUI 7, from a registry in Bodyshell's own format.
- `ink`. For: A terminal app in React and TypeScript, on Ink. Colour fallbacks down to none, ASCII symbols, settings kept in settings.toml. An Agent page in the agent profile: conversation, reasoning, plan, tool calls with approvals, diffs and code, played by a demo you replace with your own agent. Against: A terminal interface: text in the terminal's cells, no window of its own. It needs Node.js to run. Its base components come with every project of the template; one by one, they and its agent components install only into an Ink 8 project, from a registry in Bodyshell's own format.
- `opentui`. For: A terminal app in React and TypeScript on OpenTUI, whose native core lays out with flexbox, reads the mouse and brings a scroll box and a text field of its own. Colour fallbacks down to none, ASCII symbols, settings kept in settings.toml; the tests draw the interface on OpenTUI's test renderer, with a clock they move by hand. An Agent page in the agent profile: conversation, reasoning, plan, tool calls with approvals, diffs and code, played by a demo you replace with your own agent. Against: A terminal interface: text in the terminal's cells, no window of its own. It needs Bun to run, not Node.js. OpenTUI is young (0.9), so its API still moves; built and tested in CI on Windows, Linux and macOS. Its base components come with every project of the template; one by one, they and its agent components install only into an OpenTUI 0.9 project on Bun, from a registry in Bodyshell's own format.
- `ratatui`. For: A terminal app in Rust on Ratatui and crossterm, in the terminals of Windows, Linux and macOS. Colour fallbacks down to NO_COLOR; the interface is tested on Ratatui's TestBackend. An Agent page in the agent profile: streaming answers, reasoning, tool calls with approvals, diffs and code, on a demo an app replaces with its own agent. Against: A terminal interface: text in the terminal's cells, no window of its own. Built and tested in CI on Windows, Linux and macOS. Its base components come with every project of the template; one by one, they and its agent components install only into a Ratatui 0.30 project, from a registry in Bodyshell's own format.
- `terminalgui`. For: A terminal app in C# on Terminal.Gui 2 and .NET 10, with the library's own views (list, table, text field, tabs, dialog, progress bar) in the template's theme. The interface is tested on a simulated terminal: dotnet test draws it, reads the screen back and presses its keys. Against: A terminal interface: text in the terminal's cells, no window of its own. Built and tested in CI on Windows, Linux and macOS. No 256-colour palette: Terminal.Gui writes 24-bit colours or the terminal's 16, so a 256-colour terminal gets the 16. Its base components come with every project of the template; one by one, they and its agent components install only into a Terminal.Gui 2.6 project, from a registry in Bodyshell's own format.
- `textual`. For: A terminal app in Python on Textual, styled with TCSS, set up with uv. Colour fallbacks down to NO_COLOR, ASCII symbols, settings kept in settings.toml; tested with Textual's Pilot. An Agent page in the terminal: streaming answers, reasoning, plan, tool calls with approvals, diffs, played by a demo until a real agent replaces it. Against: A terminal interface: text in the terminal's cells, no window of its own. It needs Python 3.12 or newer to run. Built and tested in CI on Linux and macOS, not on Windows. Its base components come with every project of the template; one by one, they and its agent components install only into a Textual 8.2 project, from a registry in Bodyshell's own format.
- `tview`. For: A terminal app in Go built from widgets: tview's table, list, text field, checkbox, dropdown and button, each with its own keys. The mouse works on every control: a click opens a page, presses a button or takes a choice, the wheel scrolls. One executable, no runtime to install; go test drives the whole app on tcell's simulation screen, without a terminal. Against: Built and tested in CI on Linux and macOS. A terminal interface: text cells, no images; colours depend on the terminal (256 or 16 colours, NO_COLOR). tview has no tabs, progress bar, spinner nor scrolling column: the template writes its own; one by one, its components install only into a tview 0.42 project, from a registry in Bodyshell's own format.
<!-- /create-bodyshell docs: pros-and-cons -->
