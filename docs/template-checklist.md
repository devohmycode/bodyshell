# Template checklist

What every template under `templates/` must have, and where the twenty-three stand: fifteen windowed apps (`vue`,
`react`, `svelte`, `solid`, `angular`, `avalonia`, `winui`, `dioxus`, `gpui`, `gpui-ce`, `slint`, `zgx`, `flutter`,
`pyside`, `egui`) and eight terminal apps (`ink`, `textual`, `ratatui`, `bubbletea`, `terminalgui`, `opentui`, `tview`,
`ftxui`). Part 1 is the checklist; part 2 compares the templates with it. Written on 2026-12-04 for six templates,
redone the same day for fifteen; the eight added on 2026-12-05 (`angular`, `flutter`, `pyside`, `egui`,
`terminalgui`, `opentui`, `tview`, `ftxui`) were compared on 2026-12-05.

Commands run from `packages/create-bodyshell` unless said otherwise (build the tool first: `npm run build`).

```bash
node dist/cli.js check --source ../.. --stack <name>   # one template against the checklist, and all its profiles generated
node dist/cli.js check --source ../..                  # all templates (what CI runs); --out <dir> keeps the projects
node dist/cli.js tokens --source ../.. --check         # tokens.json and docs/tokens.md match the themes; contrast
node dist/cli.js registry --source ../.. --check       # React, Vue and Svelte registries still match
node dist/cli.js docs --source ../.. --check           # the root README's table of stacks matches the facets
npx create-bodyshell verify                            # in a generated project: the manifest's verify, then contrast
```

Tags. **[check]**: `check` verifies the item and names it by its number when it is missing: `✗ E2 …` fails the
check, `! J1 …` is a note that does not (an `experimental` template gets notes where a `stable` one fails, for L2, L3
and L4). **[tokens]**: `tokens --check` fails on it. **[verify]**: `verify` runs it in a generated project, and every
CI job runs `verify`. Untagged items are checked by hand: running the app, reading the code. **(windowed)**: does not
apply to terminal apps. Section T applies to terminal apps only.

## 1. The checklist

Use the [interaction rules](interactions.md) to check keyboard access, focus, live language changes and
fallbacks for reduced motion, opaque surfaces and text. Apply them to the features each profile keeps.

### A. Window

- A1. (windowed) A title bar drawn by the app, or the system's when the README says so. Check: "What is inside";
  `decorations: false`, `with_decorations(false)`, `no-frame: true`, `ExtendsContentIntoTitleBar`; the bar's file.
- A2. A navigation (rail, pane or sidebar) that folds, with the app's name or mark on top. Terminal apps: T1.
  Check: run the app; the window file above.
- A3. (windowed) Minimize, maximize and close (own buttons, or the system's drawn over the bar), and the bar moves
  the window. Check: run the desktop shell; the bar's code (`titleBarOverlay`, `SetTitleBar`, the kit's `TitleBar`).
- A4. (windowed) Templates with an optional desktop shell (`vue`, `react`, `svelte`, `solid`, `angular`) still run
  in a browser: `--without desktop` builds (CI's `web-<stack>` jobs).
- A5. (windowed) The window's surface: the system's material (Mica, Acrylic) or a frosted veil drawn by the app, with
  a setting that turns it off or makes it solid. Check: the README's settings table.

### B. Pages

- B1. A Home page. Check: router, page list or `pages/` folder.
- B2. An appearance or settings page: mode (system, light, dark), accent where the stack has one, language, and the
  settings the README lists. Terminal apps: theme, language, symbols, colour depth (shown), settings file.
- B3. An About page (or an About section of Settings) with the app's name and version.
- B4. **[check]** A `gallery` module showing every control, removable (`--without gallery`): it exists and is not
  required. Windowed apps show at least the 24 base components of `docs/gui-components.md` (L8); terminal apps show
  the nine base components (T9).

### C. Settings kept between launches

- C1. Appearance settings and the language survive a restart (localStorage, a settings file, `ui.persist`).
  Check: change a setting, relaunch; the README's settings table (setting, key, values, default).
- C2. They live under a key or folder of the app's own, renamed by an identity token, so that two generated apps do
  not share them; so is a variable that moves the folder (`BODYSHELL_CONFIG_DIR`, `BODYSHELL_DATA_DIR`). Check: the
  key (`STORAGE_KEY`, `APP_DIR`, `APP_ID`, `AppFolder`) in `identity.tokens` and `identity.include`; then G4.
- C3. "Restore the defaults", and the README says what it keeps (language, folded pane). Check: the English
  catalogue; the README.

### D. Languages

- D1. English and French texts for every page, control label and dialog (also those of optional modules).
- D2. English is the default: fixed, or the system language with English as the fallback (terminal apps: "System"
  reads `LC_ALL`, `LC_MESSAGES`, then `LANG`). The README says which.
- D3. A language choice in the settings (English, French, and "System" where the template follows the device).
- D4. **[verify]** A check, in the manifest's `verify`, that every text has its translation and none is orphaned:
  the template's own `scripts/check-messages.mjs` (vue, svelte, solid, angular, avalonia, winui, zgx) or tests (Rust
  `every_text_of_the_interface_has_its_french`, `test/i18n.test.tsx`, `tests/test_i18n.py`, `i18n_test.go`,
  `test/l10n_test.dart`, `I18nTests.cs`, `tests/i18n_test.cpp`). A type
  (`Messages`) finds a missing text, not an orphan. The root `scripts/check-*-messages.mjs` no longer exist.
- D5. That check runs in CI for each profile, through `verify`, since a module's texts leave with the module. The
  `cli` job also runs the native templates' scripts on the templates themselves (avalonia, winui, zgx).
- D6. Texts of a module sit in files or blocks the module owns (`gallery.en.json`, `jsonKeys`, `@bodyshell:if` in
  `en.ts`, `fr.toml`, `Resources.resw`, `bodyshell.po`).

### E. Manifest (`bodyshell.template.json`)

- E1. **[check]** Loads (schema 1, kebab-case modules, `requires`, `when` and profiles name known modules, `facets`
  well formed) and has `stack`, `title`, `description`, `requirements`. A test of the tool validates every manifest
  against `schema/bodyshell.template.schema.json`.
- E2. **[check]** A `core` module with `required: true`; every other module is optional and has a `title` and
  `description`.
- E3. **[check]** Profiles `minimal` and `full` (`"modules": ["*"]`), others as the stack needs; `defaultProfile`
  names one of them. A module marked `onRequest` is in no profile, `*` included, and no profile lists it: a project
  has it only with `--with`; `check` generates it with the `full` profile.
- E4. **[check]** Every file rule, JSON key or item of every module, and every `components.messages` glob, matches
  something; every profile generates. A module's `requires` are modules that exist.
- E5. **[check]** npm packages, scripts and package fields only a module uses are declared on it (`npm`, `scripts`,
  `packageFields`), and what is declared exists; Cargo, NuGet or Go dependencies of a module are behind markers. The
  crates of a component's block in `Cargo.toml` are those its `packages.cargo` declares, and the same holds for its
  `packages.pip` (`pyproject.toml`), `packages.nuget` (the `.csproj` and `Directory.Packages.props`) and `packages.go`
  (`go.mod`, where the components that share a module share its block). In a native registry on an npm toolkit, where
  `package.json` holds no marker, the `packages.npm` of the base item and of each component are the packages their
  own files import, at the ranges of `package.json`'s `dependencies`. Check by hand that nothing is missing: generate
  `minimal` and build it.
- E6. **[check]** `install.command` and `next` give the commands to start; `components` is declared when single
  components can be added (`add <name>`), and `check` loads their catalogue.

### F. Markers

- F1. **[check]** Every `@bodyshell:if <expr>` names modules of the manifest, or components as `component:<name>`,
  in the file's own comment syntax. In a shared translation file, use `project:<module>` for page or settings
  texts that must stay out when `add` brings only individual components of that module.
- F2. **[check]** Every marker is closed (`@bodyshell:end`), and none, nor any `@bodyshell-example`, is left in a
  generated project.
- F3. The README's optional parts (profile table, module sections) are behind markers too.

### G. Identity

- G1. **[check]** Tokens turn the template's name into the app's: display name (`{name}`), its name in code (`{slug}`,
  or `{pascal}`, `{snake}`, `{constant}` where the stack names things so), and where the stack has one, the
  identifier (`{id}`, which `--id` sets). Placeholders: `{name}`, `{slug}`, `{pascal}`, `{snake}`, `{constant}`,
  `{id}`, `{initial}`.
- G2. Storage keys, settings folder, environment-variable prefix (`BODYSHELL_*`), window titles, `index.html` title.
- G3. Executable, package, crate and project names (`package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`,
  `*.csproj`, `tauri.conf.json`, `.rc` file), and the `renames` of files that carry the name (icons included).
- G4. `identity.include` lists every file that holds one of these names. Check: `check --out <dir>`, then `grep -rli
  bodyshell` leaves only what is meant (repository links, "create-bodyshell", notices, channel names, gallery samples).
- G5. **[check]** Notices and licence files are not rewritten (no `include` glob matches `LICENSE*` or
  `THIRD_PARTY_NOTICES*`).

### H. Documentation and licence

- H1. **[check]** README sections. `check` wants eight: `Getting started`, `Created from a template`, `What is inside`
  (or `What the template holds`, `What the app holds`), `Theme`, `Translations` (or `Languages`), `Adding a page`,
  `Renaming the app` (or `Renaming the application`), `Third-party licences`. By hand: `Stack`, the settings table,
  `Keys` for terminal apps, the differences from the source or the shared shell.
- H2. The README's requirements match the manifest's `requirements`, the toolchain files (`rust-version`,
  `rust-toolchain.toml`, `global.json`, `engines`, `go.mod`, `requires-python`) and CI.
- H3. **[check]** A licence file for the template's own code (`LICENSE`) and `THIRD_PARTY_NOTICES.md` (with the
  licence texts it asks to keep, e.g. `LICENSE-APACHE-2.0.txt`).
- H4. Every project the code was taken from is in the notices and in the README's licence table.

### I. Icon

- I1. (windowed) An app icon in the formats the shell needs (`.ico`, `.icns`, `.png`, favicon), renamed after the app
  when its file carries the name, and a README line saying how to replace it.

### J. CI (`.github/workflows/templates.yml`)

- J1. **[check]** One job per template, matrix over every profile the manifest declares (and `--without` cases that
  matter). `check` notes (`!`) a template that no job names; the profiles are checked by hand.
- J2. The build has no warning: warnings are errors (`RUSTFLAGS: -D warnings`, `TreatWarningsAsErrors`,
  `svelte-check --fail-on-warnings`, pytest `filterwarnings = ["error"]`, `go vet`) or the job fails on any. Strict
  `tsc` only turns type errors into failures, not a bundler's warnings.
- J3. Each job generates the project and runs `create-bodyshell verify` in it with the template's toolchain, so CI
  runs what people and agents run; a desktop shell gets its own build (`cargo check` of `src-tauri`).
- J4. The `cli` job covers the template (`check` runs without `--stack`).

### K. Mentions

- K1. **[check]** Root `README.md`: row in the Templates table. Its row in the table of stacks is written by `docs`
  from the facets (L1). A template's scripts live in its own `scripts/`; the root `scripts/` row lists the
  repository's.
- K2. **[check]** `packages/create-bodyshell/README.md`: row in the Stacks and profiles table.
- K3. CLI help and errors in `src/cli.ts` name no list of stacks to keep up (they point to `list`); examples use
  only modules the stack has.
- K4. Registries (`registry/`), for React, Vue and Svelte (shadcn's format) and for the templates whose manifest
  declares a native one (Bodyshell's format: the native templates, solid, angular, ratatui, terminalgui, textual,
  bubbletea, ink, opentui, tview and ftxui): `registry --check` passes, and CI installs every item (`test-registry.sh`,
  `test-native-registry.sh`).

### L. For coding agents

- L1. **[check]** `facets`: platforms, languages, rendering (`browser`, `webview`, `native`, `terminal`),
  `desktopShell` (`tauri`, `electron`, `null`), maturity, two or three pros and cons. A `desktopShell` needs the
  `desktop` module; a web template is drawn by the browser. `list --json`, `recommend` and `docs` read them.
- L2. **[check]** **[verify]** `verify`: the commands that check a generated project once installed (types, build,
  translations, tests), by module with `when`; the project's `bodyshell.json` records them.
- L3. **[check]** **[tokens]** **[verify]** `tokens`: the theme's format and files, roles, the nine common names
  (`background`, `surface`, `text`, `text-muted`, `accent`, `success`, `warning`, `danger`, `border`) and the text
  pairs. `create-bodyshell tokens` writes `tokens.json` (DTCG) and `docs/tokens.md`; `tokens --check` fails when they
  are stale or a pair is below 3:1, warns below 4.5:1; `verify` reads the project's theme again and checks the pairs.
  `edges` (fail below 3:1) and `badges` (judged as texts) are optional.
- L4. **[check]** `AGENTS.project.md` and `CLAUDE.project.md` (`@AGENTS.md`), renamed `AGENTS.md` and `CLAUDE.md` in
  every profile, named after the app (in `identity.include`), at most 150 lines.
- L5. **[check]** Where components come one by one, `components.examples` names the gallery files, and each component
  has an example there between `@bodyshell-example <name>` and `@bodyshell-example-end`. Without it, a note.
- L6. **[check]** Each component opens with the comment that describes it, whose first sentence ends within 200
  characters: `list --components`, `show` and the registries publish it.
- L7. `maturity`: `stable` only with L2, L3 and L4 (`check` fails a stable template without them); `experimental`
  says in `cons` what is missing.
- L8. **[check]** Windowed apps only: each of the 24 base components of `docs/gui-components.md` is declared, under
  its name or as an alias in `components.items.<name>.aliases`, and has an example marked in a file of
  `components.examples`. The names are in `packages/create-bodyshell/base-components.json`; `check` fails a template
  that lacks one.

### T. Terminal shell (terminal apps only, `docs/tui-shell.md`)

- T1. The shell: header (mark, name, page; theme and language on the right), navigation pane (current page `▸`)
  folded by Ctrl+B and by itself below 70 columns, scrolling content, status bar with the keys that work where the
  focus is; the shared keys (arrows or k j, Tab, 1 … 9, Esc, `?` help, q, Ctrl+C); the mouse where the library reads
  it. Check: run at 80 × 24; the rendering tests.
- T2. Below 60 × 20, only "The terminal is too small (60 × 20 at least)"; back as soon as there is room.
- T3. Leaving gives the terminal back (main screen, cursor, line mode, colours) on q, on Ctrl+C and after a crash
  (panic, unhandled exception). Check: the start-up code's handlers.
- T4. `NO_COLOR` (any value) turns every colour off; emphasis then uses bold, underline and reverse video.
- T5. Colour depth: truecolor when `COLORTERM` is `truecolor` or `24bit`, or `WT_SESSION` is set; else 256 colours
  when `TERM` holds `256`; else 16. The Appearance page names the variable.
- T6. The nine shared colours with their 256- and 16-colour fallbacks (also in `tokens`, L3); in 16 colours the
  terminal's own background and text, the selection in reverse video. "System" theme: the terminal's background where
  the library can tell, else `COLORFGBG`, else dark.
- T7. Unicode symbols by default; ASCII (`+ - |`, `[x]`, `(*)`, `>`, `...`) by setting, `BODYSHELL_ASCII=1`, or a
  terminal without UTF-8.
- T8. One `settings.toml` (theme, language, symbols, pane) in the app's configuration folder; `BODYSHELL_CONFIG_DIR`,
  renamed after the app, points it elsewhere; unknown values fall back to defaults; written beside itself, then moved.
- T9. The nine base components on the Components page (module `gallery`): selectable list, table, text field,
  checkbox, tabs, dialog with a confirmation, progress bar, spinner, toast; usable with the keyboard, each covered by
  a rendering test.

Items: 61 (A 5, B 4, C 3, D 6, E 6, F 3, G 5, H 4, I 1, J 4, K 4, L 7, T 9), of which 22 marked **[check]**, 3
**[verify]** (D4, L2, L3) and 1 **[tokens]** (L3). Windowed only: A1, A3, A4, A5, I1. Terminal only: T1 to T9 (T1
stands for A2).

## 2. The twenty-three templates against the checklist

Read in the repository and run on 2026-12-04 (the first fifteen) and 2026-12-05 (the eight added that day), while
other sessions were editing it: for the **[check]** items, a later `check` is the reference. Legend: ✓ verified in the
files or by the tool, ✗ missing, partial, n/a, "not checked". No app was run and no template was built: run-time items
(A2, A3, C1, T1 to T3) rest on code, tests and README. G2 to G4 rest on every profile generated with `check --out` and
grepped for `bodyshell`.

### Tool results, 2026-12-04

- `npm run build`: passes.
- `check --source ../..`: exit 0. Every profile of the fifteen templates generates; no error. Notes: `svelte` L5
  (no `components.examples`), `winui` L3 (no `tokens`). Components found: vue 78 and react 78 (all in their
  registries), svelte 43, solid 27, avalonia 1.
- `tokens --check`: exit 0. The fourteen contracts are up to date (winui has none); no pair below 3:1. Pairs below
  4.5:1, reported as warnings: vue, svelte and dioxus 4 each, react and solid 3 each, zgx 1 (gap 10).
- Also run: `docs --check` exit 0; `registry --check` exit 1, react and vue out of date (gap 9).

### Tool results, 2026-12-05

- `check --source ../..` on the 23 templates: exit 0, no error. Notes: `flutter` and `winui` L3 (no `tokens`: Material
  and WinUI compute their colours), `svelte` L5 (no `components.examples`, and no `@bodyshell-example` marker in its
  gallery). Components found for `angular`: 28.
- `tokens --check`, `registry --check`, `docs --check`: exit 0. `npm test`: 73 tests pass.
- Each profile of the eight new templates generated and passed `verify`, run apart from the agents that built them.
  None of them has run in CI yet, so all eight say `experimental`.
- For the comparison, `check --stack <name> --out <dir>` on each of the eight: no error; note `flutter` L3. Components
  found: angular 28, flutter 1 (`confirm-dialog`). `tokens --check` on the seven contracts: up to date, no pair below
  3:1; below 4.5:1 only angular's three, the same as react and solid (gap 10).

### Tool results, after the base components (2026-12-05)

- `check --source ../..`: exit 0. L8 passes on the fifteen windowed templates; the `svelte` L5 note is gone.
  Components: vue 91, react 90, svelte 45, angular 33, solid 32, each native template 24. The E6 and L8 rows below
  give these numbers, and the K4 row the registries as of 2026-12-12; the other rows date from the comparison
  above.
- What the base components still miss in behaviour is listed in `docs/gui-components.md`, "Behaviour still short of
  this document".

### Windowed apps

| Item | vue | react | svelte | solid | avalonia | winui | dioxus | gpui | gpui-ce | slint | zgx | angular | flutter | pyside | egui |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `check` | ✓ | ✓ | ✓, note L5 | ✓ | ✓ | ✓, note L3 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓, note L3 | ✓ | ✓ |
| `tokens --check` | ✓, 4 low | ✓, 3 low | ✓, 4 low | ✓, 3 low | ✓ | n/a | ✓, 4 low | ✓ | ✓ | ✓ | ✓, 1 low | ✓, 3 low | n/a | ✓ | ✓ |
| L7 maturity | stable | stable | stable | stable | stable | experimental | stable | stable | stable | stable | stable | experimental | experimental | experimental | experimental |
| B4 E1–E6 F1 F2 G1 G5 H1 K1 K2 L1 L2 L4 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| A2 B1 B2 C1 C2 D2 D3 D6 F3 H2 J3 J4 K3 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| A1 title bar | ✓ own | ✓ own | ✓ own | ✓ own | partial: system's | ✓ own | ✓ own | ✓ own | ✓ own | ✓ own | ✓ own | ✓ own | partial: system's | partial: system's | ✓ own |
| A3 window buttons | ✓ own | ✓ system's | ✓ own | ✓ own | ✓ system's | ✓ system's | ✓ own | ✓ kit's | ✓ | ✓ own | ✓ | ✓ own | ✓ system's | ✓ system's | ✓ own |
| A4 runs without desktop | ✓ | ✓ | ✓ | ✓ | n/a | n/a | n/a | n/a | n/a | n/a | n/a | ✓ | n/a | n/a | n/a |
| A5 material or veil | ✓ veil | ✓ Mica | ✓ veil | ✓ veil | ✗ | ✓ Mica | ✓ veil | ✓ Mica | ✓ blur | ✓ Mica | ✓ glass | ✓ veil | ✗ | ✗ | ✗ |
| B3 About | partial | partial | partial | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| C3 restore defaults | partial | partial | partial | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✓ | ✓ | ✓ | ✓ |
| D1 French texts | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | partial: Qt's menu | ✓ |
| D4 text check | ✓ script | partial: type | ✓ script | ✓ script | ✓ script | ✓ script | ✓ tests | ✓ tests | ✓ tests | ✓ tests | ✓ script | ✓ script | ✓ tests | ✓ tests | ✓ tests |
| D5 text check in CI | ✓ | partial | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| E6 components | 91 | 90 | 45 | 32 | 24 | 24 | 24 | 24 | 24 | 24 | 24 | 33 | 24 | 24 | 24 |
| L8 base components | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| G1 identifier | `{id}` | `{id}` | `{id}` | `{id}` | none | none | `{id}` | slug | slug | slug | slug | `{id}` | `{id}` | `{id}` | slug |
| G2–G4 names renamed | ✓ | ✓ | ✓ | ✓ | partial: icon | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| H3 licence texts | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | partial: no BSD-3 text | ✓ | ✓ |
| H4 sources in notices | ✓ | ✓ | not checked | not checked | ✓ | not checked | not checked | ✓ | ✓ | not checked | ✓ | ✓ | ✓ | ✓ | ✓ |
| I1 icon | ✓ | ✓ | ✓ | ✓ | partial | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| J1 profiles in CI | partial | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| J2 warnings fail | partial | partial | ✓ | partial | ✗ | ✗ | ✓ | ✗ | ✗ | ✓ | ✗ | partial | ✓ | ✓ pytest | ✓ `-D warnings` |
| K4 registry | ✓ shadcn-vue | ✓ shadcn | ✓ shadcn-svelte | ✓ native | ✓ native | ✓ native | ✓ native | ✓ native | ✓ native | ✓ native | ✓ native | n/a | ✓ native | ✓ native | ✓ native |
| L3 tokens | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ (note) | ✓ | ✓ 6 of 9 | ✓ 6 of 9 | ✓ 6 of 9 | ✓ | ✓ | ✗ (note) | ✓ | ✓ |
| L5 examples | ✓ | ✓ | note, in progress | ✓ | n/a | n/a | n/a | n/a | n/a | n/a | n/a | ✓ | n/a | n/a | n/a |
| L6 descriptions | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | n/a | n/a | n/a | n/a | n/a | ✓ | ✓ | n/a | n/a |

Notes on cells. A1 for `avalonia` is a choice (README: the system's title bar, as in Filee). A3 "system's": react's
`titleBarOverlay`, winui's caption buttons over its own bar (`ExtendsContentIntoTitleBar`); gpui's are drawn by
`gpui-component` 0.12's `TitleBar` (`title_bar.rs`: minimize, maximize or restore, close; the system's on macOS).
A5, from the READMEs: frosted overlay or veil (vue, svelte, react, solid, dioxus), Mica or Acrylic (react's
`desktop`, winui, gpui, slint), blur (gpui-ce), frosted glass (zgx). D2: vue, react, svelte, solid, avalonia, zgx
follow the device, English otherwise; winui follows Windows (English is the source); dioxus, gpui, gpui-ce, slint
default to English. G1 "slug": identifier derived from the slug (`APP_ID`); "none": no `{id}` token. H4 "✓" rests on
the first reading of the six original templates. L3 "6 of 9": `tokens.common` lacks `accent`, `success`, `warning`.

Notes on the four added on 2026-12-05. A1 for `flutter` and `pyside` is a choice (README, `cons`); `angular` draws its
bar under Tauri (`decorations: false`, `src/title-bar.ts`), `egui` with `with_decorations(false)` (`src/app.rs`, drag
by `StartDrag`, eight resize zones). A4: angular's `web-angular` job builds `minimal` `--without desktop`
(its matrix entry `without: desktop` in `templates.yml`). A5: angular's veil is a setting, off by default (`src/visual-effects.ts:42`); pyside and egui
say they have none (README, `cons`), flutter does not say (gap 14). D1: pyside's text-field menu (gap 16). D2:
angular, flutter, pyside follow the device, English otherwise; egui defaults to English and has no "System". E6:
flutter's one component is `confirm-dialog`, declared by `items`, so no L5 note. G1: angular's `{id}` is only in
`src-tauri/tauri.conf.json`; flutter's is the bundle and application id; pyside's the AppUserModelID and desktop file
name. H3 "no BSD-3 text": Flutter, Dart and `intl` go into the app under BSD-3-Clause, and the notices keep only their
copyright lines. H4: egui's settings code follows the gpui template, from rustyfiles (notices and README). J2: angular
fails on template diagnostics and budgets only, and its `tauri-angular` job's `cargo check` has no `-D warnings`; flutter runs
`flutter analyze` (infos and warnings fatal by default) and builds its runner with `/W4 /WX`; pyside's pytest also
fails on a QML warning (`tests/conftest.py`). D4: angular `scripts/check-messages.mjs`, flutter `test/l10n_test.dart`,
pyside `tests/test_i18n.py`, egui `every_text_of_the_interface_has_its_french` (`src/i18n.rs`).

### Terminal apps

| Item | ink | textual | ratatui | bubbletea | terminalgui | opentui | tview | ftxui |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `check` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| `tokens --check` (9 tokens, 10 pairs) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| L7 maturity | stable | experimental | stable | stable | experimental | experimental | experimental | experimental |
| B4 E1–E6 F1 F2 G1 G5 H1 J1 K1 K2 L1 L2 L4 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| T2 T4 T5 T7 T9, B1–B3, C1–C3, D1–D3, D6, G2–G4, H2, J3, J4, K3, L3 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| T1 shell, keys | ✓, no mouse | ✓ | ✓ | ✓, mouse on the pane | ✓, mouse | ✓, mouse | ✓, mouse | ✓, mouse |
| T3 terminal given back | ✓ | ✓ library's, tested | ✓ | ✓ library's | ✓ | ✓ | ✓ library's | ✓ |
| T6 fallbacks, "System" | ✓ `COLORFGBG` | ✓ `COLORFGBG` | ✓ `COLORFGBG` | ✓ asks the terminal | partial: no 256; asks, then `COLORFGBG` | ✓ asks, then `COLORFGBG` | ✓ `COLORFGBG` | ✓ `COLORFGBG` |
| T8 settings file | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F3 README markers | ✓ | ✓ | ✓ | ✓ | partial: gallery files named | ✓ | ✓ | ✓ |
| D4 D5 text check, in CI | ✓ tests | ✓ tests | ✓ tests | ✓ tests | ✓ tests | ✓ tests | ✓ tests | ✓ tests |
| H3 licence texts | ✓ | ✓ | ✓ | ✓ | partial: two BSD-2 texts | ✓ | ✓ | ✓ |
| H4 sources in notices | not checked | ✓ | not checked | not checked | ✓ | ✓ | ✓ | ✓ |
| J2 warnings fail | ✓ `tsc` only | ✓ pytest | ✓ `-D warnings` | ✓ `go vet` | ✓ `TreatWarningsAsErrors` | ✓ `tsc` only | ✓ `go vet` | ✓ `-Werror` |
| A1, A3–A5, I1 | n/a | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| K4, L5, L6 (components one by one) | ✓ native registry | ✓ native registry | ✓ native registry | ✓ native registry | ✓ native registry | ✓ native registry | ✓ native registry | ✓ native registry |

Notes on cells. T1: Ink drops the mouse reports (README "Where this template differs"); Bubble Tea's mouse opens a
page of the pane and scrolls, a click on a control does nothing (README). T3: ink `src/main.tsx` restores on
`uncaughtException` and `unhandledRejection`; ratatui `src/terminal.rs` sets a panic hook; bubbletea relies on Bubble
Tea catching panics (`main.go` does not opt out), not run; textual leaves it to Textual's driver, and
`tests/test_restore.py` runs the app in a pseudo-terminal (Linux and macOS) on q, Ctrl+C, a crash on a key and a
crash while starting (checked on 2026-12-06, see "Fixed"). H4: textual takes no code from another project, and
its notices name every package of `uv.lock` (checked on 2026-12-06). T5: textual also lets `TEXTUAL_COLOR_SYSTEM`
win. T6: bubbletea sends `tea.RequestBackgroundColor` (`internal/ui/app.go:72`) and
waits 300 ms. T9: ink `src/components/`, textual `components/` (one module each: `select_list.py`, `table.py`,
`text_field.py`…), ratatui `src/components/`, bubbletea `internal/components/`.

Notes on the four added on 2026-12-05. T1: all four read the mouse on the pane and the controls (tview
`EnableMouse`, opentui `useMouse` with the wheel). T3: terminalgui `Program.cs:37-51` (`AppDomain.UnhandledException`
and a `finally` that disposes the app; `ProgramTests.cs`); opentui `src/main.tsx:56-81` (`uncaughtException`,
`unhandledRejection` and a React error boundary call `renderer.destroy()`; OpenTUI handles the signals; only q and
Ctrl+C are tested); tview relies on tview's `recover` in `Run`, which calls `screen.Fini()`, and stops on SIGINT and
SIGTERM (`main.go:58-63`), tested after a `panic` on a terminfo screen (`internal/ui/terminal_test.go:170-213`);
ftxui `src/terminal.cpp:202-218` (`run_guarded`, `std::set_terminate`) and FTXUI's signal handlers. T6: terminalgui
takes the colour the terminal reports through the driver's `DefaultAttribute`, then `COLORFGBG`
(`AppShell.cs:99-106`), and has no 256-colour palette: Terminal.Gui writes 24-bit colours or the terminal's 16
(`Palette.cs:49-58`, said in `cons`); opentui waits up to 250 ms for OpenTUI's OSC 11 answer (`src/main.tsx:78`),
`COLORFGBG` until then; tview and ftxui read `COLORFGBG`, else dark. D2: the four read `LC_ALL`, `LC_MESSAGES`,
`LANG`, then the Windows language. J2: terminalgui `TreatWarningsAsErrors` in `Directory.Build.props` (NuGet
advisories NU1901–1904 excepted, README); ftxui `COMPILE_WARNING_AS_ERROR` with `/W4` or `-Wall -Wextra -Wpedantic`
(`CMakeLists.txt:51-58`); tview's `go vet` and `gofmt` run in CI, not in `verify` (gap 25). T9: terminalgui
`ComponentTests.cs`, opentui `test/components.test.tsx`, tview `internal/components/*_test.go` (dialog and toast in
`core_test.go`), ftxui `tests/components_test.cpp`. H4: none of the four says it took code from another project;
their dependencies (`Directory.Packages.props`, `bun.lock`, `go.mod`, `CMakeLists.txt`) are in their notices.

### Gaps, with the file or fact that shows them

1. **`vue`, `react`, `svelte`: About is a section of Settings, not a page.** `sections = ['general', 'appearance',
   'shortcuts', 'about']` in vue `src/pages/SettingsPage.vue:15` and svelte `src/pages/SettingsPage.svelte:11`; their
   pages are Home, Components, Settings (and Files in vue, react).
2. **No "restore the defaults" in `vue`, `react`, `svelte`, `zgx`.** vue and svelte reset one group at a time ("Reset
   the visual effects", "Reset the style" in `src/i18n/en.ts`), react only its veil (`src/i18n/en.ts:133`); no README
   says what a reset keeps. zgx has none: "Deleting that folder resets these settings" (README).
3. **Warnings do not fail eight templates.** avalonia, winui: no `TreatWarningsAsErrors` in `Directory.Build.props`;
   gpui, gpui-ce, zgx: no `RUSTFLAGS: -D warnings` in their jobs. vue, react, solid: strict types (`vue-tsc`,
   `typecheck`), but `vite build` warnings pass. Whether any of them warns today: not checked.
4. **`react`: the text check is the type only.** `fr.ts` is typed `Messages`, so a missing text fails `tsc`; an
   orphan does not. `react/scripts/` holds only `electron-dev.mjs`, and `verify` is `npm run build` (and `npx tsc -p
   electron` with `desktop`); vue, svelte and solid run `npm run check:messages`.
5. **Desktop shells partly built.** The `tauri-<stack>` jobs check vue `minimal` and `files` (not `agent`, `full`), svelte
   `full`, solid `minimal` and `full`. react's Electron shell is only type-checked (`npx tsc -p electron`). zgx's
   `verify` is `cargo check`, so its two `#[test]` never run in CI.
6. **`--id` acts on eight templates of 23.** Only vue, react, svelte, solid, dioxus, angular (in its desktop shell),
   flutter and pyside use `{id}`; egui and the eight terminal apps have none. The CLI README says
   each project gets "its own name, identifier and settings folder" (line 4) and documents `--id` (line 71) with no
   such limit.
7. **`avalonia`: icon files keep the template's name, and no material or veil.** `Assets/Icons/bodyshell.ico` and
   `.png` are not in `renames` (winui renames the same files to `{slug}`); a generated `MainWindow.axaml` points at
   `bodyshell.ico`. Its README offers Soft and Material You palettes, no Mica, Acrylic, blur or veil (A5).
8. **`winui`: no colour contract.** No `tokens` in the manifest, no `tokens.json` (`check` note L3, `facets.cons`
   says so), so `verify` checks no contrast; `experimental`. Windows only, and not packaged: the job's `dotnet build`
   makes the `.exe`. Fixed on 2026-12-06: `src/Bodyshell/App.xaml` writes out, under WinUI's names and with its
   values, the Fluent colours the texts use, which the `axaml` format reads; the template is `stable`.
9. **Registries out of date, in progress at the time of writing.** `registry --check`: react and vue
   `media-shortcuts`, `transport-bar` and `registry.json` out of date (vue also `docs/transport-bar.md`), components
   another session was adding.
10. **Low-contrast pairs (warnings, not failures).** vue, svelte, dioxus: `--accent-fg` on `--accent` (dark, about
    4.0:1), `--accent` on `--panel` (dark, about 3.3:1), `--danger` on `--panel` (dark, 4.27:1), `--warning` on
    `--panel` (light, 3.94:1). react, solid: `--primary-foreground` on `--primary` (dark, 3.69:1), `--success` and
    `--warning` on `--background` (light, 3.61:1 and 3.15:1). zgx: `accent.text` on `accent` (dark, 3.83:1).
11. **`svelte`: components without examples, in progress at the time of writing.** No `components.examples` in its
    manifest (note L5) for 43 components in `src/components/ui`; other sessions were adding svelte components.
12. **`gpui`, `gpui-ce`, `slint`: six of the nine common names.** Their `tokens.common` lacks `accent`, `success` and
    `warning`, so the "Common names" table of their `docs/tokens.md` cannot be compared with the other stacks'.
13. **Notices of nine of the first fifteen templates not checked** (H4), nor the terminal restore of `textual` (T3).
    Partly fixed on 2026-12-06: textual's notices and its terminal restore are checked (see "Fixed"); the notices
    of eight templates are left.

The eight added on 2026-12-05:

14. **No material or veil in `flutter`, `pyside`, `egui` (A5), and flutter does not say so.** pyside: `qml/Main.qml:20`
    paints the window, README:280 and `cons` say it is plain. egui: no transparency (`src/main.rs`, `src/app.rs:265`),
    README:259 and `cons` say so. flutter: the runner's only DWM call sets dark mode
    (`windows/runner/win32_window.cpp:285`); neither its README nor its `cons` mentions a material.
15. **`flutter`: the title bar's light or dark follows Windows, not the app's theme.** `UpdateTheme` reads
    `AppsUseLightTheme` (`windows/runner/win32_window.cpp:25-27, 274-287`), and no channel in `lib/` passes the
    app's `themeMode` to the runner: "Dark" on a light Windows gives a light bar over a dark window. From the code; not
    run.
16. **`pyside`: the menu of a text field stays English in French (D1).** `src/bodyshell/i18n.py:67-88` installs Qt's
    `qtbase_fr` and `qtdeclarative_fr`, but Qt 6.12's French catalogues lack the texts of Qt Quick's text-field menu
    (Cut, Copy, Paste, Undo…), and the app has no menu of its own. It hits `core` (the accent field of Appearance) and
    the gallery's fields. README:214 and `i18n.py:70-71` say so.
17. **Partly fixed on 2026-12-06 (see "Fixed"): CI on macOS.** Every template that lists `macos` in
    `facets.platforms` now has a `macos-latest` leg, except flutter, which runs on Windows only. egui runs on Windows
    and macOS, not Linux; tview on Ubuntu and macOS, so its `internal/i18n/locale_windows.go` is never compiled.
18. **`angular`: some warnings pass (J2).** `ng build` fails on template diagnostics (`tsconfig.json:33-35`) and
    budgets (`angular.json:62-71`), not on its other warnings; the `tauri-angular` job's `cargo check` has no `RUSTFLAGS: -D
    warnings` (as for vue, svelte and solid, gap 3).
19. **`flutter`: no colour contract either (L3).** No `tokens` (`check` note L3): Material computes the colours from
    the accent while the app runs. `test/theme_test.dart:31` checks the contrast instead (4.5:1, every swatch, light
    and dark), and `cons` says so. Fixed on 2026-12-06: `lib/theme/app_theme.dart` writes out the scheme of the
    default accent (`AppColors`), which the new `dart` format reads; other accents are still computed, and tested;
    the template is `stable`.
20. **Licence texts.** flutter: Flutter, Dart and `intl` go into the app under BSD-3-Clause, and
    `THIRD_PARTY_NOTICES.md:10-12` keeps only their copyright lines (tview and bubbletea keep the BSD text).
    terminalgui: the notices name Markdig and Oniguruma (BSD-2-Clause, `THIRD_PARTY_NOTICES.md:21, 26`) but carry
    only Tomlyn's BSD-2 text. (egui's README left out rustyfiles: fixed, see "Fixed".)
21. **Fixed on 2026-12-05 (see "Fixed"): egui's and slint's CI dropped the static C runtime.**
22. **Fixed on 2026-12-06 (see "Fixed"): `terminalgui`'s macOS settings folder was not the documented one (T8).**
23. **`terminalgui`: no 256-colour palette (T6).** Terminal.Gui writes 24-bit colours or the terminal's 16, so a
    256-colour terminal gets the 16 (`Palette.cs:49-58`); `cons` and README:144-146 say so. The colour the terminal
    reports for "System" has no test (`TerminalEnvTests.cs` covers `COLORFGBG` and the dark default).
24. **`terminalgui`: the minimal README names the gallery's catalogues (F3).** `README.md:183-184` ("one pair per
    module (`gallery.en.json`, `gallery.fr.json`)") is outside markers and stays in a `minimal` project.
25. **`tview`: `go vet` and `gofmt` run in CI, not in `verify`.** `verify` is `go build ./...` and `go test ./...`
    (manifest), the job adds `gofmt -l` and `go vet` (the `tview` job's step "Vet and format"): an agent that runs `verify` can pass
    code CI rejects. bubbletea's `verify` is the same.
26. **`opentui`: the Bun floor is never tried.** README, manifest and `engines` say Bun 1.3.14 (1.4 on Windows arm64);
    CI pins 1.4.5 (the `opentui` job's `oven-sh/setup-bun` step) and `@types/bun` is 1.4.5, so the types accept what only 1.4 has.
27. **Crash restore partly untested.** opentui's crash path (`src/main.tsx:56-81`) was tried by hand only; its tests
    cover q and Ctrl+C. ftxui on Windows: after SIGSEGV, SIGILL or SIGFPE, FTXUI 7.0.3's `RestoreTerminalEmergency`
    resets the console modes but sends no escape sequence, so the alternate screen may stay. Not run.

### Docs and code that disagree

- The checklist's README section is `Translations`; gpui (and bubbletea, dioxus, gpui-ce, ink, slint, winui) call it
  `Languages`. `check` accepts both (`README_SECTIONS` in `src/check.ts`), as it accepts `Renaming the application`
  and `What the template holds`.
- textual `facets.cons`: "Not built in CI yet", but `templates.yml` has a `textual` job (`minimal`, `full`). Fixed
  on 2026-12-05, once the job had run.
- textual README: on Windows "the app counts on truecolor"; `src/bodyshell/terminal.py` follows `WT_SESSION` and
  gives 16 colours otherwise. Fixed by 2026-12-06: the README's table of variables gives the code's rule.
- ratatui README: Windows Terminal "gets the 16 colours of the terminal"; `src/terminal.rs:83` gives truecolor when
  `WT_SESSION` is set.
- "System" theme: bubbletea asks the terminal for its background (T6) and reads no `COLORFGBG`; terminalgui and
  opentui ask, then read `COLORFGBG`; ink, textual, ratatui, tview and ftxui, whose libraries cannot ask, read
  `COLORFGBG`. The [terminal palette](tui-shell.md#palette) describes the fallback by toolkit.

The eight added on 2026-12-05 (flutter and egui also call the section `Languages`):

- angular `facets.cons`: "no job of the Templates workflow names it", but `templates.yml` has angular in `web-angular`
  (`minimal`, `full`, `minimal` without `desktop`) and `tauri-angular` (`minimal`, `full`).
- angular README:25, "A build either passes clean or fails": only template diagnostics and budgets fail (gap 18).
- angular README:338-340: a waiting button keeps the focus with `aria-disabled` and "ignores presses". The class
  `aria-disabled:pointer-events-none` (`src/components/ui/button.ts:11`) stops the mouse only; Enter and Space are
  ignored because each handler returns early (`confirm-dialog.ts:93-94`, `interface-sections.ts:158-159`), which
  neither the README nor `button.ts` asks of a new button.
- egui README:157: "All of them are in the **Appearance** page"; the pane's fold (README:166) is set by the title
  bar's button and Ctrl+B (`src/app.rs`), not on Appearance.
- pyside README, "Renaming the app": once generated, "A search for `<slug>` … finds all these places" (line 269 of a
  generated `full`); the package is `<snake>`, the variable `<CONSTANT>_CONFIG_DIR`, the title the display name, so
  it holds for one-word names only.
- opentui README:67 and ftxui README:69: a locale in `LC_ALL`, `LC_MESSAGES`, `LANG` that is not UTF-8 asks for
  ASCII; the code reads `LC_ALL`, `LC_CTYPE`, `LANG` (opentui `src/terminal.ts:57`, ftxui `src/terminal.cpp:138`).
- tview `internal/i18n/en.go:72` and ftxui `src/i18n/en.hpp:92`: "System follows the language of the device (LANG)",
  copied from `docs/tui-shell.md:163`; the code reads `LC_ALL`, `LC_MESSAGES`, `LANG`, then the Windows language.
- Home's shell card, "Header, pane, status bar, three pages" (ink, textual, bubbletea, opentui, tview), copied from the
  drawing at `docs/tui-shell.md:135`: a `full` project has four pages.
- opentui `AGENTS.project.md:19`: "never `npm` or `node`"; the same file runs `npx create-bodyshell verify` (:14, :63).
- tview `AGENTS.project.md:55`: the environment is read in `NewContext` only; `main.go:42` and `:51-52` read it too.
- ftxui `src/terminal.hpp:1-3` and README:119: the module gives back "line mode"; its own sequence only turns line
  wrapping back on (`src/terminal.cpp:186`), and FTXUI restores the tty mode.

### Fixed

- Fixed on 2026-12-04: `vue`, `react` had no MIT `LICENSE`; they now carry it, named in their README.
- Fixed on 2026-12-04: `gpui`'s README lacked `Created from a template`; it has it, with profiles, modules and `add`.
- Fixed on 2026-12-04: the CLI help example for `gpui-ce` read `--with usage`, a module it lacks; it reads `--with
  gallery`.
- Fixed on 2026-12-04: avalonia's `THIRD-PARTY-NOTICES.md` is now `THIRD_PARTY_NOTICES.md`, named so everywhere.
- Fixed by 2026-12-04: `zgx` had no French check; `scripts/check-messages.mjs` is in its `verify` and the `cli` job.
- Partly fixed by 2026-12-04, warnings as errors (gap 3): `RUSTFLAGS: -D warnings` in the slint, dioxus and ratatui
  jobs, `svelte-check --fail-on-warnings`, textual's `filterwarnings = ["error"]`, `gofmt` and `go vet` for bubbletea.
- Fixed on 2026-12-05 (gap 20): egui's README, "Third-party licences", now says that its settings code follows the
  gpui template, from rustyfiles (MIT), as its notices did.
- Fixed on 2026-12-05 (gap 21): in the egui and slint jobs, `RUSTFLAGS: -D warnings` replaced the
  `target-feature=+crt-static` of their `.cargo/config.toml` (cargo takes its flags from one source only), so CI built
  an `.exe` that needs the Visual C++ runtime. Both jobs now set `RUSTFLAGS: -D warnings -C
  target-feature=+crt-static`. gpui and gpui-ce have the same config but no `RUSTFLAGS`; dioxus and ratatui have
  `RUSTFLAGS` but no config.
- Fixed on 2026-12-06 (gap 17): every template that lists `macos`, flutter aside, is generated and verified on
  `macos-latest`, every profile. Jobs with a `matrix.os` gained it, the others became two-system matrices, the `web`
  job has macOS rows and the `tauri` job checks the shells on macOS too; slint and egui keep `+crt-static` on Windows
  only. What failed there first: dioxus's window builder (`unused_mut` under `-D warnings`, the shadow being Windows
  only), egui's tests of the window buttons and edges (macOS keeps the system's), pyside's test of a menu's shortcuts
  (macOS writes ⌘D).
- Fixed on 2026-12-06 (gap 22): terminalgui and avalonia kept their settings in `~/.config` on macOS, where .NET maps
  `ApplicationData`; they take `LocalApplicationData` there, `~/Library/Application Support`, as their READMEs say,
  and a test checks it on the macOS runner.
- Fixed on 2026-12-06 (gap 13): `textual`'s terminal restore (T3) and notices (H4). `tests/test_restore.py` runs the
  app in an 80 × 24 pseudo-terminal on Linux and macOS, presses q, Ctrl+C, or F12 bound to an error, or fails it
  while starting, then checks that the line settings are those from before, that every DEC private mode it set is
  back to a terminal's default (main screen, cursor shown, mouse, focus reports and bracketed paste off, line wrap
  on), that the kitty keyboard protocol is popped, and that colours end reset. Textual 8.2.8 passed as is; one fix:
  after a crash the app ended with code 0, now 1 (`src/bodyshell/__main__.py`). The notices name every package of
  `uv.lock` under its licence; linkify-it-py's project address was wrong (tsutsu3, not executablebooks). The
  template is `stable`.

### Not a gap

- `zgx`'s page count: "19 pages in four groups", and the `gallery` module lists 20 files: the 19 pages that
  `ui/shell/pages.luau` groups, and `ui/pages/kit.luau`, the layout helpers they share.
- `gpui`'s window buttons, "not checked" in the first reading: `gpui-component` 0.12's `TitleBar` draws them (A3).
- Ink's missing mouse: `docs/tui-shell.md` makes the mouse a bonus, and the README says Ink drops it.
- angular's waiting buttons keep the focus with `aria-disabled`, by design: `disabled` would drop the focus out of the
  dialog (`src/components/ui/confirm-dialog.ts:84-87`); README:338-340 says so, and that solid sets `disabled`.
- ftxui reads only `COLORFGBG` for "System": FTXUI 7.0.3 cannot ask the terminal for its background (it asks only for
  the cursor's position and shape, and hands other replies over as raw events); README:266 says so, and T6 allows it.
- flutter's and pyside's system title bar: a choice their README and `cons` state (A1 partial, as for avalonia).
- "Not built in CI yet" in the `cons` of flutter, pyside, egui, terminalgui and opentui: fixed on 2026-12-05, when the
  first run of the Templates workflow built every profile of every template.
- A generated `tokens.json` keeps `dev.bodyshell` and the template's theme paths: the tool writes it for every template,
  and `verify` finds the renamed theme file by the last two parts of its path (`src/tokens.ts:395-411`). winui's
  theme file sits right in the renamed folder (`src/Bodyshell/App.xaml`), so its `tokens.json` and `docs/` are in
  `identity.include` and name the project's folder.
- `CLAUDE.project.md` outside `identity.include` in the eight: it holds only `@AGENTS.md`.
- The licence section in prose in pyside, terminalgui, opentui, tview and ftxui: the tables are in the notices, as in
  ink and ratatui.

### Per template, in one line

- `vue`, `svelte`: About a section; per-group resets only; 4 low pairs. vue: Tauri CI on two profiles, registry
  stale (in progress); svelte: no component examples (in progress).
- `react`: About a section; one reset; type-only text check; Electron only type-checked; registry stale; 3 low pairs.
- `solid`: Vite warnings pass; 3 low pairs. `dioxus`: 4 low pairs. `slint`: six common token names.
- `avalonia`: system title bar (by design); icon not renamed; no material or veil; warnings pass.
- `winui`: stable since 2026-12-06, when its colours got a contract; Windows only, not packaged; warnings pass.
- `gpui`, `gpui-ce`: warnings pass; six common token names. `zgx`: no reset; `cargo check` only; warnings pass.
- `ink`: no mouse (library). `ratatui`: README on Windows Terminal colours out of date.
- `textual`: stable since 2026-12-06, once its terminal restore was tested; CI on Linux and macOS, not Windows.
- `bubbletea`: mouse on the pane and scrolling only; asks the terminal for its background.
- The eight added on 2026-12-05: built in CI since that day and stable, flutter since 2026-12-06 (`tokens`); on
  macOS too since 2026-12-06, except flutter (gap 17).
- `angular`: `cons` says no job names it; `ng build` and `cargo check` warnings pass; waiting buttons rely on their
  handlers for the keyboard; 3 low pairs.
- `flutter`: system title bar (by design) whose light or dark follows Windows; no material, unsaid; tokens of
  the default accent (other accents tested); CI on Windows only; no BSD-3 text.
- `pyside`: system title bar (by design); no material (said); text-field menu English in French; the renaming search
  line fits one-word names only.
- `egui`: CI on Windows and macOS; no material (said); no `{id}`.
- `terminalgui`: no 256 colours (library); gallery catalogues named in a minimal README; two BSD-2 texts missing.
- `opentui`: asks the terminal for its background; Bun floor untried; crash restore tried by hand only; README names
  `LC_MESSAGES` for UTF-8.
- `tview`: CI on Ubuntu and macOS; `go vet` and `gofmt` in CI, not in `verify`; "(LANG)" hint.
- `ftxui`: `COLORFGBG` only (library); a crash on Windows may leave the alternate screen; README names `LC_MESSAGES`
  for UTF-8; "(LANG)" hint.
