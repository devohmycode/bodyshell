# Bodyshell: notes for coding agents

Bodyshell is a set of UI templates, one per stack, and `create-bodyshell`, the command line tool that makes a project
from a template with only the modules of a profile. [README.md](README.md) says everything at length; this file is
what an agent needs to change the repository safely.

These notes are for working on this repository. A project made from a template gets its own notes from the
template's `AGENTS.project.md` and `CLAUDE.project.md`, renamed `AGENTS.md` and `CLAUDE.md`.

## Where things are

| Path | What it holds |
| --- | --- |
| `packages/create-bodyshell` | The tool, in TypeScript. Its sources are in `src/`. Its data files are `needs.json` (what `recommend` asks) and `base-components.json` (the 24 base components). JSON schemas are in `schema/`, tests in `test/`. |
| `templates/<stack>` | One working app per stack, with its manifest `bodyshell.template.json`. |
| `registry/` | The React, Vue and Svelte components as shadcn, shadcn-vue and shadcn-svelte registries, and the native templates' components in Bodyshell's own format (`registry/README.md`). Generated. |
| `skills/bodyshell` | The skill for agents that use the tool. Its `references/` tables are generated. |
| `docs/` | The rules templates share: [template-checklist.md](docs/template-checklist.md) (what every template must have), [gui-components.md](docs/gui-components.md) (the 24 base components of a windowed app), [tui-shell.md](docs/tui-shell.md) and [tui-agent.md](docs/tui-agent.md) (the terminal shell and its Agent page), [media.md](docs/media.md). |
| `scripts/` | `test-registry.sh` (installs a registry into a new project), `test-native-registry.sh` (adds every item of a native registry to a project made by the tool and to one made by `cargo new`, `uv init`, `flutter create`, `go mod init` or by hand (winui's, `scripts/native-registry/winui`, avalonia's, `scripts/native-registry/avalonia`, terminalgui's, `scripts/native-registry/terminalgui`, ink's, `scripts/native-registry/ink`, opentui's, `scripts/native-registry/opentui`, ftxui's, `scripts/native-registry/ftxui`, solid's, a Vite app, `scripts/native-registry/solid`, and angular's, an app as `ng new` makes it, `scripts/native-registry/angular`), which must build without a warning, pass their tests and not change when the items are added again), `test-media-contracts.mjs`, `check-component-tests.mjs` (the web templates' component tests share one list of checks), `agent-scenarios.mjs`. |
| `.github/workflows/templates.yml` | CI: the tool's tests on every run, then each template generated and verified per profile, and each registry installed with its stack (`test-registry.sh` in the jobs `registry react`, `registry vue` and `registry svelte`, `test-native-registry.sh` in `registry angular`, `registry bubbletea`, `registry dioxus`, `registry egui`, `registry flutter`, `registry ftxui`, `registry gpui`, `registry gpui-ce`, `registry ink`, `registry opentui`, `registry pyside`, `registry ratatui`, `registry slint`, `registry solid`, `registry terminalgui`, `registry textual`, `registry tview`, `registry winui`, `registry avalonia` and `registry zgx`). A pull request builds only the templates whose `templates/<stack>/` or `registry/<stack>/` it changes, and every template when the tool's sources, the workflow or a script the template jobs run change (not the tool's tests and README, `docs/*.md` or the scripts `create-bodyshell` runs alone). A change to `test-registry.sh` builds react, vue and svelte; one to `test-native-registry.sh`, angular, avalonia, bubbletea, dioxus, egui, flutter, ftxui, gpui, gpui-ce, ink, opentui, pyside, ratatui, slint, solid, terminalgui, textual, tview, winui and zgx; one to `scripts/native-registry/<stack>/`, that stack. It builds each template on one system: Linux, or Windows for the desktop shells Linux does not build. A push to main, a run started by hand and a pull request labelled `full-ci` build everything on every system. `templates passed` fails when any job failed: with `create-bodyshell`, it is the check to require. |
| `.github/workflows/release.yml` | Publishes the tool to npm on a `create-bodyshell-v<version>` tag. |

## Commands

From `packages/create-bodyshell`, after `npm install`:

```bash
npm test                                               # builds the tool, then its tests
node dist/cli.js check --source ../..                  # every template, every profile generated (what CI runs)
node dist/cli.js check --source ../.. --stack <name>   # one template
node dist/cli.js tokens --check --source ../..         # colour contracts up to date, contrasts
node dist/cli.js registry --check --source ../..       # registries up to date
node dist/cli.js docs --check --source ../..           # generated tables up to date; without --check, rewrites them
```

To try a template as a user would, generate a project, install it with the template's `install` command, then verify
it:

```bash
node dist/cli.js ../../out/demo --stack <name> --profile <profile> --source ../.. --no-git --yes
cd ../../out/demo && node ../../packages/create-bodyshell/dist/cli.js verify
```

`verify` runs the template's own `verify` commands (build, tests, translation check), then the contrast of
`tokens.json`. Every command answers in JSON with `--json`.

## When a change is done

- If the tool changed, `npm test` passes.
- `check` passes. Its codes (B4, K1, L8, T9…) are the items of `docs/template-checklist.md`.
- `tokens --check`, `registry --check` and `docs --check` pass.
- Every profile of each template you touched generates, builds without a warning and passes `verify`.
- Say plainly what you could not check: a window by eye, a screen reader, Linux or macOS, CI.

## Rules for templates

### What the tool reads and writes

- **Manifest.** `bodyshell.template.json` says which files, packages and marked blocks belong to each module. Its
  format is `packages/create-bodyshell/schema/bodyshell.template.schema.json`.
- **Module markers.** Code that belongs to a module sits between `@bodyshell:if <module>` and `@bodyshell:end`, in
  the file's comment syntax, each alone on its line.
- **Component markers.** What a component adds to a shared file (`src/controls.rs`, `Cargo.toml`,
  `locales/fr.toml`…) sits between `@bodyshell:if component:<name>` and `@bodyshell:end`. The block stays when the
  project keeps the component: through its module, or one by one with `add`. `check` fails on a marker that names an
  unknown component (item F1).
- **Component packages.** The crates a component's block adds to `Cargo.toml` are declared in
  `components.items.<name>.packages.cargo` (name, version, features, and `package` or `defaultFeatures` when needed),
  the Python packages its block adds to the dependencies of `pyproject.toml` in `packages.pip` (name, specifier as
  `version`, extras as `features`), the NuGet packages its blocks add to a `.csproj` (`PackageReference`) and to
  `Directory.Packages.props` (`PackageVersion`) in `packages.nuget` (name, version), the Go modules its blocks add to
  the requirements of `go.mod` in `packages.go` (module path as `name`, version); `check` compares them (item E5). A
  Go module is required once: the components that share one share its block, their names joined by `||`
  (`@bodyshell:if gallery || component:list || component:table`), and a requirement marked `// indirect` is no
  component's. `package.json` holds no comment, so no block: the npm packages a component's own files import, the
  toolkit's and the base item's aside, are declared in `packages.npm` (name, and as `version` the range
  `package.json`'s `dependencies` give it), and `check` compares them with those imports (item E5).
- **Native items.** A native template whose manifest has `components.registry` with `"format": "native"` (avalonia,
  bubbletea, dioxus, egui, flutter, ftxui, gpui, gpui-ce, ink, opentui, pyside, ratatui, slint, terminalgui, textual, tview, winui and zgx,
  and solid and angular, web templates whose components are the files of `components.dir`) gets `registry/<stack>/` in Bodyshell's own item format (`registry/README.md`): the base item that
  `components.registry.base` lists, and an item per component. `add` installs them in a project of the template and
  in any other project of the same toolkit. An item is read from its component's blocks: lines in a translation file
  become its texts, lines in `Cargo.toml`, `pyproject.toml`, a `.csproj`, `Directory.Packages.props` or `go.mod` must
  be its declared packages, other lines become insertions after the line before them. A NuGet item's files land in the
  folder of the template's `.csproj` and name the app only by its root namespace (`{pascal}`), a Go item's only by its
  module's path (`{slug}`, which a Go file imports the module's own packages by): any other identity token in them
  fails `registry`. An npm or CMake item's files name the app in no way: any identity token in them fails `registry`.
  A TypeScript translation file (ink's `src/i18n/en.ts`: an exported object, one text a line) or a C++ one (ftxui's
  `src/i18n/en.hpp`: a list of `{"key", "text"},` lines) is a file of the base item, which keeps of its texts those
  the base's code shows; a component's texts, in its block, are merged into it. A CMake toolkit (ftxui) is what the
  template's `CMakeLists.txt` fetches, by the version its `FetchContent_Declare` names; a component declares no
  package, and its sources are lines of a file the base item brings (ftxui's `cmake/Components.cmake`), in its block.
  An item is read with the modules of its own files kept, so a block whose condition also
  names the component's module (`agents || component:usage`) is not in the item: mark with the component alone what
  the item must carry. A JSON translation file (zgx's) holds no marker: `components.items.<name>.messageKeys` and
  `components.registry.base.messageKeys` list the keys that hold the texts. After changing a component or its blocks, run
  `registry`, then `scripts/test-native-registry.sh <stack>`, which the CI job `registry <stack>` runs.
- **Names.** The app's name, slug, identifier and storage keys come from the manifest's identity tokens, never
  written by hand. `bodyshell` must not leak into a generated project.
- **Folders never copied.** The tool never copies folders named `node_modules`, `target`, `bin`, `obj`, `dist`,
  `dist-electron`, `AppPackages`, `BundleArtifacts`, `.venv`, `__pycache__`, `.pytest_cache`, `.git` or `.vs`. No
  source folder may bear one of these names. List any other build folder in the manifest's `exclude`.
- **Generated files.** Never edit them by hand; run the command again:
  - `tokens.json` and `docs/tokens.md` in a template: `tokens --stack <name>`;
  - `registry/`: `registry`;
  - the root README's table of stacks (between its `create-bodyshell docs` markers) and
    `skills/bodyshell/references/`: `docs`;
  - `scripts/surface-effects/reference.html`: `node scripts/surface-effects/build.mjs` from the repository root,
    after a change to `docs/surface-effects.json`, `scripts/surface-effects/` or the React or Vue colours. CI fails
    while it is out of date.

### What every template offers

- **Texts.** Every text exists in English and French; no interface text is written in the code. Each template has
  its own translation check, which `verify` runs.
- **Colours.** Every colour comes from the theme. Text pairs in `tokens.json` aim for 4.5:1: `tokens --check` and
  `verify` fail below 3:1 and report a pair below 4.5:1.
- **Windowed templates.** They offer the 24 base components of `docs/gui-components.md`:
  - each is declared under its name, or as an alias in `components.items.<name>.aliases`;
  - each is shown in the gallery, in a block marked `@bodyshell-example <its own name>` and closed by
    `@bodyshell-example-end`;
  - the marker line holds the marker alone;
  - never quote the marker text in a comment: `check` reads it anywhere in a gallery file, and the generator drops
    every line that holds it;
  - `check` fails on a missing one (item L8).
- **Tests of the web templates' base components.** `vue`, `react`, `solid` and `angular` drive their gallery in
  Chromium (`tests/components`, module `gallery`, run by `verify`):
  - `checks.ts`, `base-components.spec.ts` and `warm-up.setup.ts` are the same file in all four: change react's,
    then copy it; `scripts/check-component-tests.mjs` compares them;
  - `gallery.ts` is each template's own: where every sample is on its Components page.
- **Terminal templates.** They follow `docs/tui-shell.md` (shell, keys, palette, nine base components). Their `agent`
  profile follows `docs/tui-agent.md`.

### Adding a template

1. **Write it.** Build `templates/<stack>` with its manifest, `README.md`, `LICENSE`, `THIRD_PARTY_NOTICES.md`,
   `AGENTS.project.md` and `CLAUDE.project.md`.
2. **Add its rows.** Add a row to the Templates table of the root README and to the Stacks table of
   `packages/create-bodyshell/README.md` (items K1 and K2).
3. **Add a CI job.** Add a job to `.github/workflows/templates.yml` (item J1). Copy an existing one: it needs `cli`
   and `changes`, runs only `if` its stack is in `changes`'s list, and goes into the `needs` of the last job,
   `templates passed`.
4. **Regenerate the docs.** Run `docs`.
5. **Mark it experimental.** Keep `facets.maturity` at `experimental` until the workflow has passed.

## Working with other agents

Several agents or sessions often work in this repository at once.

- **Stay in your folder.** Write only in the template or package your task is about. Report what shared files
  (READMEs, workflow, `docs/`, the tool) need, unless the task is to change them.
- **Edit shared files with care.** Read a shared file just before editing it, and change it with exact replacements,
  never by rewriting the whole file.
- **Build the tool privately.** When others may be building it too, build it in a copy of
  `packages/create-bodyshell` in your own temporary folder: a real copy, never a link. Run that copy with
  `--source <repository>`.
- **Clean up.** Never delete or overwrite what another agent made. Delete your own generated projects and build
  outputs when you are done.

## Conventions

- **Language.** Code, comments and documentation are in English. Templates ship English and French, English by
  default.
- **Dependencies.** Pin today's stable versions. Ask before adding a new library dependency to a template.
- **Releases.** A template is released by tagging the repository `<stack>-v<version>`. Until then, the tool takes
  the default branch. The tool itself is published to npm by tagging `create-bodyshell-v<version>`, the version
  of its `package.json` (`.github/workflows/release.yml`). Only the maintainer tags.
