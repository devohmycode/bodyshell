# Bodyshell

Notes for coding agents working on this app. It was started from the `ftxui` template of create-bodyshell: a C++20
terminal app on FTXUI, built with CMake. [README.md](README.md) says everything at length; this file is the short
version.

## Commands

```bash
cmake -S . -B build                                  # once: configures, downloads FTXUI and doctest
cmake --build build --config Release --parallel 4    # builds build/bodyshell and the tests
./build/bodyshell                                    # runs the app in this terminal (q quits)
npx create-bodyshell verify                          # after every change: configure, build, ctest, colour contrast
```

`verify` runs the checks that `bodyshell.json` lists (configure, build, then `ctest`: rendering on FTXUI's screen in
memory, keys, settings, palette, translations) then checks that every text stays readable on what it stands on. A
change is done when it passes; `--json` gives its result to a program. Warnings are errors in the app's own code: fix
them, never turn the flag off.

Never drive the interface by looking at a real terminal: the tests draw it on an FTXUI `Screen` in memory.
`test::App` (`tests/support.hpp`) draws the shell (`draw()` returns the screen as rows of text), presses keys with
`press({…})` and `type("…")`, clicks with `click(x, y)` and moves the clock with `advance(…)`.
<!-- @bodyshell:if agents -->
The Agent page's demo plays on that clock: a test sends a message, then calls `advance(100ms)` and `draw()` until the
event it waits for has come (`run_until` in `tests/agent_page_test.cpp`); `shell->agent()` gives the page's state.
<!-- @bodyshell:end -->

## Where things are

- The shell (header, navigation pane, status bar, help, dialogs, toasts) and the keys, mouse and time that move it:
  `src/shell.hpp`, `src/shell.cpp`, with the list of pages in `Shell::Shell`. The event loop and the terminal taken and
  given back: `src/main.cpp`, `src/terminal.cpp` (which also reads `NO_COLOR`, `COLORTERM`, `WT_SESSION`, `TERM`, the
  locale and `COLORFGBG`).
- Pages: `src/pages/`, one file each; `src/pages/page.hpp` holds `Page` (a page's controls in Tab order), `Doc` (the
  column of items a page lays out, which the shell scrolls) and the layout helpers.
- Components: `src/components/`, one file each, each an FTXUI component with `OnEvent` and `OnRender`, most of them
  wrapping FTXUI's own (button, checkbox, menu, input) to draw them in the theme.
- Colours: `src/theme/light.json` and `src/theme/dark.json` (truecolor and 256 colours, turned into a header by
  `cmake/Palette.cmake`), the 16-colour palette and the styles of `Theme` in `src/theme/theme.cpp`. `docs/tokens.md`
  lists each colour with its role and the pairs that must stay readable; `tokens.json` holds the same for tools.
  Drawing characters, Unicode and ASCII: `src/theme/symbols.hpp`.
- Every text, in English and French: a key with its English in `src/i18n/en.hpp` and its French in `src/i18n/fr.hpp`,
  named in the code through `tr("key")`; `src/i18n/i18n.hpp`. The i18n tests keep both in step.
- Settings and their file `settings.toml`: `src/settings.cpp`; the Appearance page: `src/pages/appearance.cpp`.
<!-- @bodyshell:if agents -->
- The Agent page: `src/pages/agent.hpp`, `src/pages/agent.cpp` (layout, keys, mouse, hints; the shell hands it the
  content area, its keys and the mouse in `src/shell.cpp`). Its eleven components, the conversation's data and events
  (`events.hpp`, with the pure `Conversation::apply`) and the demo's script and player (`demo.cpp`): `src/agent/`. A
  real agent plugs in through `agent::Source` (`src/agent/source.hpp`) in place of the demo:
  `shell->agent().connect(…)`. Tests: `tests/agent_events_test.cpp`, `tests/agent_components_test.cpp`,
  `tests/agent_page_test.cpp`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The Components page, which shows the nine base components: `src/pages/components.cpp`, tested in
  `tests/gallery_test.cpp`.
<!-- @bodyshell:end -->
- The build: `CMakeLists.txt` (FTXUI and doctest pinned by `FetchContent`, the sources of the pages and the shell
  in `app_core`, the test suites) and `cmake/Components.cmake` (the sources of the components, the theme, text,
  elements and translations, which `use_components(app_core)` adds). The tests: `tests/`, one file per suite, each
  suite a CTest test.
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows has a key in `src/i18n/en.hpp` and `src/i18n/fr.hpp` and goes through `tr("key")`
   (with `{{"name", value}}` for values); never a text shown without `tr`. A key `en.hpp` lacks stops the build, and
   `ctest` fails when French lacks one or a text is left over.
2. Colours and emphasis come from `Theme` (`t.text()`, `t.muted()`, `t.accent()`, `t.selected(focused)`…), never a
   written colour, so that the 256-colour, 16-colour and `NO_COLOR` fallbacks keep working. Characters that are not
   ASCII come from `t.sym`, so that the ASCII choice keeps working; boxes come from `boxed`, not FTXUI's borders.
3. The shell must fit in 80 × 24 and stay usable down to 60 × 20: the tests of `tests/shell_test.cpp` check both.
4. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
5. Keep the template's shape: one page per file in `src/pages/`, one component per file in `src/components/`, every
   new `.cpp` listed (a page's in `CMakeLists.txt`, a component's in `cmake/Components.cmake`), the state kept by the
   page or the component, never in a global.
6. Standard C++20 only: the app must build with MSVC, GCC and Clang, warnings as errors.
7. Run `npx create-bodyshell verify` before saying a change is done.
<!-- @bodyshell:if agents -->
8. The Agent page's components draw the state they are given and never call a model; the conversation changes only
   through events (`Conversation::apply`), so that a test can play any exchange without a clock or a terminal.
<!-- @bodyshell:end -->

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- Appearance settings: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Translations](README.md#translations).
- A component: [Components](README.md#components).
<!-- @bodyshell:if agents -->
- A real agent in place of the demo: [Plugging a real agent in](README.md#plugging-a-real-agent-in).
<!-- @bodyshell:end -->
- The app's name: [Renaming the app](README.md#renaming-the-app).
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
