# Bodyshell registries

The components of the React, Vue, Svelte, Solid, gpui, gpui-ce, pyside, slint, zgx, dioxus, winui, egui, flutter,
avalonia, ratatui, terminalgui, textual, bubbletea, ink, opentui, tview, ftxui and angular templates, one by one, for
projects that were not made by `create-bodyshell`:

| Folder | Components | Installed with | Into |
| --- | --- | --- | --- |
| [`react/`](react/registry.json) | 124 | `npx shadcn@latest add` | a React project set up with shadcn (Tailwind CSS 4) |
| [`vue/`](vue/registry.json) | 129 | `npx shadcn-vue@latest add` | a Vue project set up with shadcn-vue |
| [`svelte/`](svelte/registry.json) | 71 | `npx shadcn-svelte@latest add` | a Svelte or SvelteKit project set up with shadcn-svelte |
| [`gpui/`](gpui/registry.json) | 24, and the base item | `npx create-bodyshell add` | a Rust project that depends on `gpui-kit` 0.12 ([how](#installing-a-gpui-component)) |
| [`gpui-ce/`](gpui-ce/registry.json) | 36, and the base item | `npx create-bodyshell add` | a Rust project that depends on `gpui_ce_kit` 0.3 ([how](#installing-a-gpui-ce-component)) |
| [`pyside/`](pyside/registry.json) | 24, and the base item | `npx create-bodyshell add` | a Python project, set up with uv, that depends on PySide6 6.12 ([how](#installing-a-pyside-component)) |
| [`slint/`](slint/registry.json) | 24, and the base item | `npx create-bodyshell add` | a Rust project that depends on Slint 1.19.1 ([how](#installing-a-slint-component)) |
| [`zgx/`](zgx/registry.json) | 24, and the base item | `npx create-bodyshell add` | a Rust app on zgx with its interface in Luau ([how](#installing-a-zgx-component)) |
| [`dioxus/`](dioxus/registry.json) | 47, and the base item | `npx create-bodyshell add` | a Rust project that depends on Dioxus 0.7.10 ([how](#installing-a-dioxus-component)) |
| [`winui/`](winui/registry.json) | 24, and the base item | `npx create-bodyshell add` | a WinUI 3 project in C# on the Windows App SDK 2.7 ([how](#installing-a-winui-component)) |
| [`egui/`](egui/registry.json) | 24, and the base item | `npx create-bodyshell add` | a Rust project that depends on eframe 0.38.0 ([how](#installing-an-egui-component)) |
| [`flutter/`](flutter/registry.json) | 25, and the base item | `npx create-bodyshell add` | a Flutter app on Dart 3.11 or newer ([how](#installing-a-flutter-component)) |
| [`avalonia/`](avalonia/registry.json) | 24, and the base item | `npx create-bodyshell add` | an Avalonia project in C# on Avalonia 12.1 ([how](#installing-an-avalonia-component)) |
| [`ratatui/`](ratatui/registry.json) | 25, and the base item | `npx create-bodyshell add` | a Rust terminal app that depends on Ratatui 0.30 ([how](#installing-a-ratatui-component)) |
| [`terminalgui/`](terminalgui/registry.json) | 27, and the base item | `npx create-bodyshell add` | a C# terminal app on .NET 10 that depends on Terminal.Gui 2.6 ([how](#installing-a-terminalgui-component)) |
| [`textual/`](textual/registry.json) | 25, and the base item | `npx create-bodyshell add` | a Python terminal app, set up with uv, that depends on Textual 8.2 ([how](#installing-a-textual-component)) |
| [`bubbletea/`](bubbletea/registry.json) | 22, and the base item | `npx create-bodyshell add` | a Go terminal app that requires Bubble Tea 2.2 or a later v2 ([how](#installing-a-bubbletea-component)) |
| [`ink/`](ink/registry.json) | 25, and the base item | `npx create-bodyshell add` | a terminal app in TypeScript on Node.js that depends on Ink 8 ([how](#installing-an-ink-component)) |
| [`opentui/`](opentui/registry.json) | 25, and the base item | `npx create-bodyshell add` | a terminal app in TypeScript on Bun that depends on OpenTUI 0.9.13 ([how](#installing-an-opentui-component)) |
| [`tview/`](tview/registry.json) | 27, and the base item | `npx create-bodyshell add` | a Go terminal app that requires tview 0.42 ([how](#installing-a-tview-component)) |
| [`solid/`](solid/registry.json) | 55, and the base item | `npx create-bodyshell add` | a Vite app in TypeScript on SolidJS 1.9.20 and Tailwind CSS 4 ([how](#installing-a-solid-component)) |
| [`ftxui/`](ftxui/registry.json) | 25, and the base item | `npx create-bodyshell add` | a C++ terminal app whose `CMakeLists.txt` fetches FTXUI 7 ([how](#installing-an-ftxui-component)) |
| [`angular/`](angular/registry.json) | 56, and the base item | `npx create-bodyshell add` | an Angular 22 app with Tailwind CSS 4 ([how](#installing-an-angular-component)) |

In a project made by `create-bodyshell`, use `npx create-bodyshell add <component>` instead: it works for every
stack and puts the texts in the project's own translation files.

These files are generated from the templates by `create-bodyshell registry`; do not edit them by hand (see
[Updating](#updating)).

## Installing

This section is about the React, Vue and Svelte registries; gpui's, gpui-ce's, pyside's, slint's, zgx's, dioxus's,
winui's, egui's, flutter's, avalonia's, ratatui's, terminalgui's, textual's, bubbletea's, ink's, opentui's, tview's, ftxui's, solid's and angular's items install with create-bodyshell (see [Installing a gpui component](#installing-a-gpui-component),
[Installing a gpui-ce component](#installing-a-gpui-ce-component),
[Installing a pyside component](#installing-a-pyside-component),
[Installing a slint component](#installing-a-slint-component),
[Installing a zgx component](#installing-a-zgx-component),
[Installing a dioxus component](#installing-a-dioxus-component),
[Installing a winui component](#installing-a-winui-component),
[Installing an egui component](#installing-an-egui-component),
[Installing a flutter component](#installing-a-flutter-component),
[Installing an avalonia component](#installing-an-avalonia-component),
[Installing a ratatui component](#installing-a-ratatui-component),
[Installing a terminalgui component](#installing-a-terminalgui-component),
[Installing a textual component](#installing-a-textual-component),
[Installing a bubbletea component](#installing-a-bubbletea-component),
[Installing an ink component](#installing-an-ink-component),
[Installing an opentui component](#installing-an-opentui-component),
[Installing a tview component](#installing-a-tview-component),
[Installing an ftxui component](#installing-an-ftxui-component),
[Installing a solid component](#installing-a-solid-component) and
[Installing an angular component](#installing-an-angular-component)).

Each item is a JSON file named after the component (`code-block.json`, `prompt-input.json`…); `registry.json`
lists them all, and `npx create-bodyshell list --stack react --components` shows them with a line each. `docs/`
holds a page per component (`docs/code-block.md`): what it is, how to get it, an example, its props, events, slots and
texts;
`npx create-bodyshell show code-block --stack react` prints it.

### From a clone of the repository

```bash
npx shadcn@latest add ../bodyshell/registry/react/code-block.json
npx shadcn-vue@latest add ../bodyshell/registry/vue/code-block.json
```

shadcn-svelte takes an item only by its URL, not by a file path: serve the folder (`npx serve ../bodyshell/registry/svelte`
or any static server), then `npx shadcn-svelte@latest add http://localhost:3000/button.json`.

### From GitHub

The repository is public, so every item has a raw address on GitHub:

```bash
npx shadcn@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/react/code-block.json
npx shadcn-vue@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/vue/code-block.json
npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/button.json
```

To install by name, declare the registry once in the project's `components.json`:

```json
{
  "registries": {
    "@bodyshell": "https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/react/{name}.json"
  }
}
```

For Vue, the same address with `registry/vue/`. Then:

```bash
npx shadcn@latest add @bodyshell/code-block @bodyshell/prompt-input
npx shadcn-vue@latest add @bodyshell/code-block
```

shadcn-svelte has no named registries: a Svelte project installs by address.

### For a coding agent: the shadcn MCP server

With `@bodyshell` named in the project's `components.json` (above), the MCP server of shadcn lets an agent find, show
and install the components, with no tool of ours:

```bash
npx shadcn@latest mcp init --client claude      # or cursor, vscode, codex, opencode
```

In a Vue project, the server is `npx shadcn-vue@latest mcp`, with the same tools. shadcn-svelte has no MCP server: an
agent runs `npx shadcn-svelte@latest add <url>` itself.

The agent then asks in plain words ("add a code block from @bodyshell"): the server searches the `@bodyshell`
registry (`search_items_in_registries`), shows an item (`view_items_in_registries`), and gives the command that installs
it (`get_add_command_for_items`): `npx shadcn@latest add @bodyshell/code-block`, which the agent runs.

Tried on 2026-12-04 with shadcn 4.24.0 in a new Vite project, against a stand-in for the registry that answers only
when the request carries an `Authorization` header: the search for "code block" gave `code-block` first, the item
showed with its files and dependencies, and its command installed it with the components and files it needs. The same
held with shadcn-vue 2.9.0 in a new Vue project (`CodeBlock.vue` and its shared files), except that its server gives
the command as `npm shadcn-vue add @bodyshell/code-block`, which npm does not run: run
`npx shadcn-vue@latest add @bodyshell/code-block`. **Both servers send the registry's `headers` on every request**,
with variables such as `${GITHUB_TOKEN}` taken from their environment, which a private copy of the registry needs.

`@bodyshell` can be put forward for shadcn's index of registries, so that projects find it without naming it in
`components.json`.

## What an item brings

- **Every file it needs.** An item holds the component, the other components it uses (a code block brings its
  button and its loader) and their shared files, so it installs alone, from a file, a URL or a namespace.
  Adding a second item rewrites the shared files with the same content.
- **Its own folder.** Files land in `components/ui/bodyshell/` (`$lib/components/ui/bodyshell/` in a Svelte
  project) and import each other with relative paths, so they never replace the project's own `button` or `dialog`:
  `import { CodeBlock } from "@/components/ui/bodyshell/code-block"`.
- **Its npm packages**, as ranges that never downgrade a newer copy the project has.
- **Its API.** `meta.api` holds, for each component the file exports, its props (type, default, whether it is
  required, the comment that documents it), the types it exports and the texts it shows, for Vue its events,
  slots and v-models, and for Svelte the props it binds (`bind:value`). `docs` sums it up in a few lines that shadcn prints once the item is installed, with a link to
  its page.
- **An example.** `meta.examples` holds the component at work, as the template's gallery shows it, with the file and
  the line it comes from; the page shows it first. The gallery is built in CI, so the example compiles; the names it
  uses without defining them come from that gallery page.

### React

The components use the project's own shadcn theme (`background`, `primary`, `muted`, `border`…), so they take
its colours and radius. An item adds what the shadcn theme lacks to the project's stylesheet: `warning`,
`success`, `chart-6` and `chart-7` colours, a `text-2xs` size, and the `shimmer`, `rise`, `typing` and
`indeterminate` animations. Classes are merged with the project's `cn` (`@/lib/utils`); `animate-in` and its
friends come from `tw-animate-css`, which `shadcn init` sets up.

A component that shows text takes it in its `labels` property, and items bring English and French sets:

```tsx
import { CodeBlock } from "@/components/ui/bodyshell/code-block";
import { en } from "@/components/ui/bodyshell/lib/labels-en";
import { fr } from "@/components/ui/bodyshell/lib/labels-fr";

<CodeBlock code={source} language="ts" labels={language === "fr" ? fr.code : en.code} />
```

### Vue

The components bring their own tokens in `components/ui/bodyshell/shared/bodyshell.css`, which each component
imports: colours as HSL triplets, light by default and dark under `.dark` on `<html>` (as shadcn-vue does). They
are named `--bodyshell-*`, so they never clash with the shadcn-vue theme; override them in your stylesheet to
restyle the components.

The texts go through vue-i18n, in English and French, under the `bodyshell` key
(`components/ui/bodyshell/shared/messages.ts`):

```ts
// An app without vue-i18n
import { createBodyshellI18n } from '@/components/ui/bodyshell/shared/messages'
app.use(createBodyshellI18n('en'))

// An app with its own vue-i18n instance (Composition API mode, `legacy: false`)
import { bodyshellPluralRules, installBodyshellMessages } from '@/components/ui/bodyshell/shared/messages'
const i18n = createI18n({ legacy: false, locale: 'en', pluralRules: bodyshellPluralRules, messages: {} })
installBodyshellMessages(i18n)
```

### Svelte

The components bring their own tokens, as in Vue: `$lib/components/ui/bodyshell/shared/bodyshell.css`, imported by
each component, with `--bodyshell-*` colours, light by default and dark under `.dark` on `<html>`. The accent is
`--bodyshell-accent-h` (hue) and `--bodyshell-accent-s` (saturation); its lightness comes from the theme.

Their texts, in English and French, are in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`, which needs no i18n
library. The components speak French when the page is (`<html lang="fr">`), else English:

```ts
import { setBodyshellLanguage } from '$lib/components/ui/bodyshell/shared/i18n.svelte'
setBodyshellLanguage('fr') // the components on screen follow
```

The toast host comes with `notify()` in `shared/toasts.svelte.ts`; mount `<ToastHost />` once, near the root.

## Native registries

A native template (Rust and its toolkit crate, Python and its toolkit's distribution, .NET and its toolkit's NuGet
package, Dart and its SDK, Go and its toolkit's module), and a terminal template on such a toolkit (ratatui, on the
Ratatui crate, terminalgui, on the Terminal.Gui NuGet package, textual, on Textual's Python distribution, bubbletea,
on Bubble Tea's Go module, tview, on tview's Go module, ink, on the Ink npm package, opentui, on OpenTUI's npm packages, run by Bun, and ftxui, on FTXUI, which CMake fetches: see [A terminal template's
items](#a-terminal-templates-items)), publishes its components in a format of Bodyshell's own, since shadcn knows
only the npm packages and the CSS of a web project. `create-bodyshell add` installs them, in a project made by `create-bodyshell` and in any other
project of the same toolkit. So does solid, a web template on SolidJS, whose components install with
create-bodyshell into a Vite app on SolidJS, not with a shadcn-style CLI (see
[Installing a solid component](#installing-a-solid-component)), and angular, on Angular's npm packages, whose
components are Angular's own standalone components and not shadcn's (see [angular's items](#angulars-items)). An
item is one JSON file; its format is
[`registry-item.native.schema.json`](../packages/create-bodyshell/schema/registry-item.native.schema.json).

The fields shadcn has keep its names and meaning:

- `name`, `title` and `description`;
- `type`: `registry:ui` for a component, `registry:style` for the base item;
- `files`, each with its `path` in the template, its `content` and its `target` in the project (`{slug}` in a target
  stands for the package's name in `Cargo.toml`, as a file named after it needs: Slint reads
  `locales/fr/LC_MESSAGES/<package>.po`);
- `registryDependencies`, the items to install first, by name;
- `docs`, what to do once it is installed.

Four fields are Bodyshell's own:

- **`toolkit`**: the toolkit's crate and the versions the item accepts, as Cargo reads a requirement (`0.3.0`
  accepts 0.3.x). The installer reads the version in the project's `Cargo.lock` and stops on another one. A toolkit
  the template takes from git (zgx, pinned by its `rev`) is checked the same way: the template's `Cargo.lock` must
  lock a version the item accepts. With `"ecosystem": "pip"`, the crate is a Python distribution, the versions a pip
  requirement (`>=6.12.1,<6.13`) and the lock `uv.lock`. With `"ecosystem": "nuget"`, the crate is a NuGet package,
  the versions a NuGet range (`[2.7.0,3.0.0)`), and the version the one the project's `.csproj` asks for, or the
  `Directory.Packages.props` above it under central package management. With `"ecosystem": "pub"`, the crate is an SDK
  that `pubspec.yaml`'s `environment` asks for (`dart` for its `sdk`, or `flutter`), the versions a pub constraint
  (`^3.11.4`), and the version the lowest one the project's constraint takes. With `"ecosystem": "go"`, the crate is a
  Go module by its path (`charm.land/bubbletea/v2`), the versions the lowest one the items accept, in its major version
  (`v2.2.0` accepts v2.x from v2.2.0 on), and the version the one the project's `go.mod` requires. With
  `"ecosystem": "npm"`, the crate is an npm package, the versions an npm range (`^8.0.0`), and the version the lowest
  one that the range `package.json` gives the package takes (in its `dependencies`, else its peer, development or
  optional ones). With `"ecosystem": "cmake"`, the crate is the name a `FetchContent_Declare` of the project's
  `CMakeLists.txt` gives the toolkit (`ftxui`, in any case), the versions read as Cargo reads them (`7.0.3` accepts
  7.x from 7.0.3 on), and the version the one its `GIT_TAG` or its `URL` names (`v7.0.3`,
  `…/tags/v${FTXUI_VERSION}.tar.gz`, a variable `set()` before it filled in), or the least one a
  `find_package(ftxui 7.0 …)` asks for. A C++ project has no package manager: a CMake item declares no package.
- **`packages`**: the crates to add to `Cargo.toml` (name, version, features), or the Python packages to add to the
  dependencies of `pyproject.toml` (name, specifier, extras), or the NuGet packages to reference in the `.csproj`
  (name, version, which goes to `Directory.Packages.props` under central package management), or the Go modules to
  require in `go.mod` (path, version; `go mod tidy` then requires those they need), or the npm packages to add to the
  `dependencies` of `package.json` (name, range), by ecosystem, as the template's manifest declares them.
- **`messages`**: the item's texts, as the template's translation files hold them, and merged into the project's file
  in its own format: in a TOML file (gpui-ce's `locales/fr.toml`) or a gettext catalogue (slint's `.po`), its texts in
  another language keyed by their English text; with `"keyed": true`, keyed by their TOML table and key, as pyside's
  `locales/en.toml` and `fr.toml` hold them (`control.on` is `on` under `[control]`), each going into its table; in a
  JSON file (zgx's `ui/locales/en.json` and `fr.json`), its texts in that file's language, English too, keyed by their
  dotted path (`"ds.select.placeholder"`), each at the top under its whole key with `"flat": true` (avalonia's
  `Assets/i18n/en.json`, and `gallery.en.json` for a module's own texts: the language is the last part of the name); in a `.resw` file (winui's `Strings/fr-FR/Resources.resw`), its texts in
  the language of the file's folder, English too, keyed by their name; in a TypeScript module that exports an object
  of texts, one a line (ink's `src/i18n/en.ts` and `fr.ts`: `'home.title': 'Welcome',`), its texts in that file's
  language, English too, keyed by their key, each on a line before the one that closes the object; in a C++ header
  that declares a list of texts, one a line (ftxui's `src/i18n/en.hpp` and `fr.hpp`: `{"home.title", "Welcome"},`),
  the same, before the line that closes the list (`});`). A text already there is not written twice.
- **`register`**: the lines the component adds to files the project already has, such as its `pub mod` line. Each has
  a `file`, an `anchor` (the line it goes after; null for the start of the file, and the end of the file when the
  anchor is not there) and the `line` itself. A line with `"continues": true` belongs to the block of the line before
  it, as one of the component's marked blocks gave them: a block goes in whole, after the block before it when that is
  its anchor, and is left alone when the file has it already, its lines one after the other; a line of it that is
  elsewhere in the file (a `}`, an attribute) does not count.

A path may name the project's own package with a placeholder: pyside's items land in `src/{snake}/`, which the
installer fills from the project's `pyproject.toml` (`[tool.uv.build-backend] module-name`, else `[project] name`).
A NuGet item's paths start from the folder of the project file, and its C# and XAML name the project's root namespace
`{pascal}`, which the installer fills from the `.csproj` (`RootNamespace`, else the file's name). A pub item's Dart
files import the project's package as `package:{snake}/…`, which the installer fills from `pubspec.yaml`'s `name`. A
Go item's files import the module's own packages by its path, `{slug}/internal/theme`, which the installer fills from
`go.mod`'s `module` line. An npm or a CMake item's files name the app in no way, since nothing in a Node or a C++
project gives a name to fill.

```json
{
  "$schema": "https://raw.githubusercontent.com/devohmycode/bodyshell/main/packages/create-bodyshell/schema/registry-item.native.schema.json",
  "name": "slider",
  "type": "registry:ui",
  "title": "Slider",
  "description": "A value within a range, by steps.",
  "categories": ["controls"],
  "toolkit": { "crate": "gpui_ce_kit", "version": "0.3.0" },
  "registryDependencies": ["base"],
  "packages": {
    "cargo": [{ "name": "num-traits", "version": "0.2", "defaultFeatures": false, "features": ["std"] }]
  },
  "messages": [{ "language": "fr", "target": "locales/fr.toml", "texts": { "Volume": "Volume", "Muted": "Muet" } }],
  "register": [{ "file": "src/controls/mod.rs", "anchor": "// The controls, one file each.", "line": "pub mod slider;" }],
  "docs": "Call slider() from src/controls/slider.rs.",
  "meta": { "template": "gpui-ce", "module": "controls", "components": [] },
  "files": [
    {
      "path": "src/controls/slider.rs",
      "content": "// A value within a range, by steps.\npub fn slider(value: f32) -> f32 {\n    value.clamp(0.0, 1.0)\n}\n",
      "target": "src/controls/slider.rs"
    }
  ]
}
```

The registry derives an item from the template itself. Whatever a component adds to a shared file sits in a block
marked for it (`@bodyshell:if component:slider` … `@bodyshell:end`): the lines of that block become `register`
insertions, those of a translation file become `messages`, and those of `Cargo.toml`, `pyproject.toml`, a `.csproj`,
`Directory.Packages.props` or `go.mod` are the packages its manifest declares (`check` makes sure they agree; a Go
module is required once, so the components that share one share its block, their names joined by `||`).
`package.json` holds no comment, so no marker: the npm packages an item declares are those its own files import, the
toolkit's aside (and the base item's, for a component), which `check` compares too. An item never
carries the base item's files: a component that is the toolkit's own control in the base's theme (most of winui's, a
few of avalonia's) brings no file. A JSON translation file holds no comment, so no
marker: the manifest lists the keys that hold each component's texts (`components.items.<name>.messageKeys`, and the
base's in `components.registry.base.messageKeys`), and the item carries what is under them in each file, but for the
keys of the components it needs.

The base item holds what every component reads: for gpui-ce, the theme, the accent, the translation code and the
state the controls share (its fonts are not in it: the app registers them, or the system's stand in); for zgx,
Zeron's themes and tokens, the words' catalog, the motion, the glass and the pieces the components share; for winui, the
theme's colours and the styles of a page, the accent, and the texts with the code that reads them; for avalonia, the Soft
theme's colours and what every control shares, the icons, reduced motion and the window zoom, and the texts with the
code that reads them. In a project not made
by `create-bodyshell`, the installer puts it in first; in a project made by `create-bodyshell`, the project already
has it. Of its translation files, the texts its own files show come as `messages`, merged into the project's own
(the rest belong to the template's pages); a translation file the project lacks is made, even with no text, since the
base's code may read it. A TypeScript translation file is a module the base's code imports: the base item brings it
as a file, its object holding the texts the base's files show and nothing else, and the other items' texts are merged
into it. A template whose components belong to its core keeps them all in every project it makes; the
registry still reads each item with its own components only, so their blocks tell them apart.

### A terminal template's items

ratatui is the first terminal template with a native registry, and the pattern the other terminal templates follow. Its
items are native items like the others (Rust, with the toolkit Ratatui locked in `Cargo.lock`), with what a terminal
interface asks:

- **The base item** holds what every component draws with: the palette in light and dark with its fallbacks (256
  colours, 16 colours, `NO_COLOR`) and the styles drawn with it, the Unicode and ASCII symbols, text measured in
  terminal columns, the translation code with an empty catalogue, and the components' module with the keys they share
  and the tests' helpers. It reads none of the template's settings: the app gives the theme its mode, its colour depth
  and its symbols, from its own settings or the environment. The shell (header, pane, status bar), taking the terminal
  (raw mode, alternate screen, panic hook) and the settings file stay the template's.
- **A component** is one file that keeps its own state, takes the keys that concern it and draws itself with the theme
  it is given. Its texts come from the caller, already translated, so a base component brings no text; its item adds
  its `mod` line to the components' module.
- **What a component adds to a shared file** sits in a block of its own: a symbol only it draws (the state marks of a
  plan, the caret of a text still arriving), in the symbols' struct, in the Unicode set, in the ASCII set and in the
  test that checks the ASCII set; its French texts, in a block of `locales/fr.toml` beside its module's, never inside
  it, since a project that adds the component one by one does not have the module.
- **The components of a page that a module brings** (the Agent page's) need the lines that the module's own blocks
  would drop. In ratatui, `mod agent;` in `src/main.rs` is marked `agents || component:agent-model`, after a
  `#[allow(dead_code)]` marked `!agents && component:agent-model`, since no page draws them yet; what they share
  (`src/agent/mod.rs` and the conversation's data) is a component of its own, `agent-model`, which each of them needs,
  and the page's demo is one too (`agent-demo`), so that the shared module declares no file a project lacks.
- **Tests that hold in any project.** The base's tests pass in a project with none of the template's texts: they quote
  no text of the catalogue (a text quoted in the code of a base file is carried as the base's), and the catalogue's
  test takes an empty `locales/fr.toml`.

terminalgui follows the same pattern in C#, with what .NET changes. A component adds no line to a shared file: the
compiler takes every file of the project's folder, so an item is its files and its texts. Its texts are keys of flat
JSON catalogues (`Locales/agents.en.json` and `agents.fr.json`), which hold no marker: the manifest lists each
component's keys (`messageKeys`), and `add` merges them into the project's catalogues, made when it lacks them. The
marks the agent components draw (states, folding, text still arriving) are in `agent-model`'s `Marks.cs`, beside the
conversation's data, rather than in the base's symbols. Its tests are a project of their own, so the items carry none:
the template's tests check them in a project it made, and a project written by hand
(`scripts/native-registry/terminalgui`) draws them all on a simulated terminal.

textual follows the same pattern in Python, with what Textual asks:

- **A component's look** is TCSS: each one's rules, its ASCII boxes (`App.-ascii`) among them, sit in one block of the
  components' stylesheet (`components/components.tcss`, `agents/agents.tcss`), after a comment line that names no
  other: the item inserts its block after that line, which no project holds twice, where a `}` would not tell one rule
  from another. A component that needs another comes before it in the file, so that its block follows that line too.
- **Its texts are keyed** (`hint.move` is `move` under `[hint]`, in `locales/en.toml` and `fr.toml`): a base component
  names the texts of the keys it answers (its `HINTS`, which the app's status bar shows), so its item brings them,
  in a block shared by the components that name the same text (`component:list || component:table`). An agent
  component that shows the shell's keys (help, quit) shows them under keys of its own (`agent.hint_help`), since the
  shell's texts do not come with the base.
- **The module's stylesheet in the app.** `src/<package>/app.py` loads `agents/agents.tcss` under
  `agents || component:agent-model`, as ratatui declares its module: a project made by `create-bodyshell` without the
  Agent page gets the agent components' look with them. The page's own rules are the app's (`app.tcss`).

bubbletea follows the same pattern in Go, the first registry of Go modules:

- **A component adds no line to a shared file.** Go compiles every file of a package's folder, so an item is its
  files, its test beside it (`list.go` and `list_test.go`), and its texts. A file imports the module's own packages
  by the module's path, which the item leaves as `{slug}` and `add` fills from the project's `go.mod`.
- **Its texts are keys of flat JSON catalogues** built into the app (`internal/i18n/locales/agents.en.json` and
  `agents.fr.json`), as terminalgui's: the manifest lists each component's keys (`messageKeys`), and `add` merges
  them into the project's catalogues, made when it lacks them. The translation code reads every catalogue of the
  folder, by the language its name ends with.
- **Its modules are requirements of `go.mod`** (`packages.go`): the Bubbles module, for the components drawn on it.
  `go.mod` requires a module once, so its block names every component that needs it
  (`gallery || agents || component:list || component:table…`), and the modules it requires in turn (`// indirect`)
  sit in blocks of the same kind, so that a project made by `create-bodyshell` builds as soon as a component is
  added. Any other project runs `go mod tidy` once the items are in.
- **What reads the app's own names stays the template's.** The environment variable that asks for ASCII symbols
  (`internal/theme/env.go`) and the test that every text of the catalogues is used (`internal/i18n/usage_test.go`)
  are not in the base: its tests hold in a project with other texts, or none.

ink follows the same pattern in TypeScript on Ink and React, with what Node changes:

- **Its toolkit is an npm package**, which `package.json` asks for. That file holds no comment, so a component marks
  nothing in it: the packages an item declares are those its own files import (React, for the base item), and `add`
  writes them into the `dependencies` of `package.json`.
- **A component adds no line to a shared file.** A module imports what it uses, so an item is its files and its texts,
  and a component whose file imports another's needs that component (`select` takes the type of its options from
  `radio-group`; the text field and the composer both bring `text-editing.ts`, which is no component). An item's files
  name the app in no way, since nothing fills a name in a Node project.
- **Its texts are keys of TypeScript catalogues** (`src/i18n/en.ts` and `fr.ts`: an exported object, one text a line),
  which the base's code imports. The base item brings them as files with no text of the template's pages; a
  component's texts sit in a block of its own in both, never inside its module's, and are merged into the project's
  catalogues by key.
- **What only the template needs stays out of the base**: reading the terminal and the settings, and the texts that
  name their values (`src/i18n/names.ts`). The types the theme and the catalogues are written with (the colour depth,
  the mode, the language) are the base's, and the session of `agent-model` takes its source from the app: the Agent
  page gives it the demo, so the model does not need `agent-demo`.

opentui follows ink's pattern on OpenTUI and React, with what Bun and OpenTUI change:

- **Its toolkit is OpenTUI's core** (`@opentui/core`), which `package.json` asks for at the version the template pins
  (OpenTUI is young, its API still moves); the base item adds OpenTUI's React renderer and React, at the template's
  versions. `add` reads `package.json` as for ink, and in a project on Bun (a `bun.lock`, a `packageManager`
  `bun@…` or an `engines.bun`) its hints name `bun add` and `bun install` in place of npm's commands.
- **The base also brings the keys** (`src/keys.ts`): the hook a component reads them with while it has the focus,
  over OpenTUI's keyboard, where a key one component kept (`key.preventDefault()`) is skipped by the others.
- **The imports name the TypeScript files themselves** (`./ui.tsx`), which Bun runs as they are.
- **The session of `agent-model` runs on the renderer's clock**, which OpenTUI's test renderer lets a test move by
  hand: there is no clock of its own.

tview follows bubbletea's pattern in Go, with what tview's widgets change:

- **A component is a tview primitive** that draws itself on tcell's screen with the theme it holds a pointer to:
  tview's own widget in the app's look where tview has it (the list, the table, the text field, the checkbox, the
  button, the dropdown, the composer), else written as tview writes its own (the tabs, the progress bar, the
  spinner, the radio group, the dialog, the notification, the column that scrolls). Its file and its test are the
  item; its texts, keys of the flat JSON catalogues, as bubbletea's.
- **What every component reads is the base's**: text drawn and measured in terminal cells, the text, line and rule,
  and the frame that boxes draw with, with the interfaces the column that scrolls measures a primitive by (`Sized`,
  `Wide`), so that a setting or a button does not need the column.
- **Only tview's own modules.** No component needs a module that the toolkit and the base do not require, so
  `go.mod` marks no block for a component.

ftxui follows the same pattern in C++ on FTXUI, the first registry of a CMake toolkit:

- **Its toolkit is what `CMakeLists.txt` fetches.** A C++ project has no lock file and no package manager: `add`
  reads FTXUI's version from the `FetchContent_Declare` that names it (its `GIT_TAG`, or the release its `URL`
  points at), and no component needs a library that FTXUI does not bring.
- **A component's sources are lines of `cmake/Components.cmake`**, a file of the base item: its list of sources holds
  the base's, then one block per component after a comment line every project of the base has
  (`# The components, one line each.`), and `use_components(<target>)` builds them into a target of the app. An item
  inserts its lines after that comment, or after those of a component it needs; the app's `CMakeLists.txt` names no
  component. A component is a header and a source, the base components FTXUI's own (a `Menu`, an `Input`, a
  `Button`) drawn in the theme, or written as FTXUI writes its own.
- **Its texts are keys of C++ catalogues** (`src/i18n/en.hpp` and `fr.hpp`: a `constexpr` list of
  `{"key", "text"},` lines), which the translation code checks when it compiles: a key the English list lacks stops
  the build. The base item brings them as files holding only the language's name (`lang.name`, which the
  translation code shows), so that a list is never empty; a component's texts sit in a block of their own in both,
  merged by key.
- **The marks only an agent component draws** (a plan's states, the caret of a text still arriving, the mark of
  something new below) sit in `src/theme/symbols.hpp`, in a block of that component in the struct, in the Unicode set
  and in the ASCII set, as ratatui's. What reads the app's settings and the environment (`src/terminal.hpp`,
  `src/env.hpp`) stays the template's.

### angular's items

angular is a web template with a native registry, as solid is: its components are standalone Angular components, which
shadcn does not know how to install, on Angular's npm packages. Its items are native items on the npm toolkit
`@angular/core`, as ink's, with what a web page asks:

- **A component is one file**, `src/components/ui/<name>.ts`, a standalone component or a set of directives, with its
  template inline and its look in Tailwind CSS classes. It adds no line to a shared file of the code: the component
  that uses it imports it, and the services it needs (the CDK's dialogs, overlays, announcer) are provided in the root.
  A component whose file imports another's needs that component (the dialog brings the button and the icon); a file
  that is no component, such as where a menu, a popover or a tooltip stands (`lib/placement.ts`), comes with each
  component that imports it.
- **The base item is the theme and the catalogues.** `src/components/ui/theme.css` holds the colour tokens in light
  and dark (`.dark` on `<html>`), the Tailwind CSS 4 theme that names them, the borders, the animations of
  `tw-animate-css` and reduced motion; `src/components/ui/lib/id.ts` gives the ids that tie a label to what it names;
  `src/i18n/en.ts` and `fr.ts` are the catalogues, empty. The app imports the theme after Tailwind CSS in its own
  style sheet: the template's `src/styles.css` does, with what is the app's alone (its fonts, its page, its view
  transitions). The base item adds `tw-animate-css` to `package.json`.
- **What a component adds to the theme** sits in a block of its own in `theme.css`, after a comment line that names no
  other (`/* What a component adds to the theme: … */`): the native select's rules, the checkbox's check that draws
  itself, the progress bar that runs while its end is unknown. Its item inserts its block after that line.
- **Its texts are keys of TypeScript catalogues in groups** (`ui: { dialog: { close: "Close" } }`), as the template's
  `src/i18n/en.ts` and `fr.ts` write them. A component shows no text of its own: the app gives it its words in its
  `labels` input (`[labels]="t().ui.dialog"`), so its item brings them in both catalogues, keyed by their path
  (`ui.dialog.close`), and `add` puts each into its group, making the groups the file lacks. A catalogue's group of a
  component sits in a block marked for it; a text is a string, not a function (the progress bar's value is
  `"{value}%"`, the share standing for `{value}`).
- **Its toolkit is the version the template pins**, which the items' range takes (`^22.3.0`): `add` reads the lowest
  version of the range the project's `package.json` gives `@angular/core`, as for ink. Each item declares the packages
  its own files import (`cn`, `class-variance-authority`, `lucide`, `@angular/cdk`), at the template's versions.

### Installing a gpui-ce component

[`gpui-ce/`](gpui-ce/registry.json) holds the base item and 36 components: the 24 base components of
[docs/gui-components.md](../docs/gui-components.md) and six more controls (`tree`, `clipped-text`, `explained-button`,
`password-field`, `radio-details` and `confirm-option`), all in `src/controls/`, the five agent components
(`conversation`, `composer`, `markdown`, `usage` and `provider-identity`, in `src/ai/`) and `agent-look`, which those
five share.
`npx create-bodyshell list --stack gpui-ce --components` lists them; each has a page in
[`gpui-ce/docs/`](gpui-ce/docs/), which `npx create-bodyshell show <name> --stack gpui-ce` prints, with what it brings
and an example from the gallery.

create-bodyshell is not on npm yet. Until it is, build it in a clone (`npm ci && npm run build` in
`packages/create-bodyshell`) and write `node <clone>/packages/create-bodyshell/dist/cli.js` where the commands below
say `npx create-bodyshell`.

#### In a project made by create-bodyshell

Every profile already has the base, the controls and `agent-look`, which belong to the template's core; the
`minimal` profile lacks the five agent components, which belong to its `agents` module. Commit, then, at the root of
the project:

```bash
npx create-bodyshell add conversation composer                        # by name
npx create-bodyshell add ../bodyshell/registry/gpui-ce/markdown.json  # or by the item's file or address
cargo build
npx create-bodyshell verify
```

`add` takes the component from the template at the project's version (`bodyshell.json`), whether it is named or given
by file: it brings the components it needs (`conversation` brings `provider-identity` and its icons), its line in
`src/ai/mod.rs` and its French texts in `locales/fr.toml`. A component the project already has is reported as present,
and nothing changes.

#### In any other gpui_ce_kit 0.3 project

The same items install into a Rust project that depends on `gpui_ce_kit` 0.3, edition 2024 and Rust 1.95 or newer
like the template. From a new one:

1. **Depend on the toolkit and lock it.** The items' code calls the toolkit `gpui_kit`, so it is added under that name.
   `add` reads its version in `Cargo.lock` and stops when the project does not lock it (`E_TOOLKIT_MISSING`) or locks a
   version other than 0.3.x (`E_TOOLKIT_VERSION`). `cargo add` writes both files:

   ```bash
   cargo new my-app
   cd my-app
   cargo add gpui_ce_kit@0.3.0 --rename gpui-kit   # gpui-kit = { version = "0.3.0", package = "gpui_ce_kit" }
   ```

2. **Add the components**, at the root of the project. The base item comes first on its own, then the items each
   component needs:

   ```bash
   npx create-bodyshell add slider conversation --stack gpui-ce                          # from the registry on GitHub
   npx create-bodyshell add slider conversation --registry ../bodyshell/registry/gpui-ce  # from a clone
   ```

   The base brings `src/theme.rs`, `src/accent.rs`, `src/i18n.rs`, `src/controls.rs` with the controls' shared files,
   an empty `locales/fr.toml`, and the crates `serde`, `toml` and `log`. The base components go into `src/controls/`,
   the agent components into `src/ai/`, the providers' icons into `assets/providers/`, and their French texts into
   `locales/fr.toml`.

3. **Declare the modules** in `src/main.rs` (`pub mod` in a library): `controls`, the base's `accent`, `i18n` and
   `theme`, which an app uses only in part, and `ai` once an agent component is there:

   ```rust
   mod ai; // with an agent component (src/ai/mod.rs)
   mod controls;
   #[allow(dead_code)]
   mod accent;
   #[allow(dead_code)]
   mod i18n;
   #[allow(dead_code)]
   mod theme;
   ```

4. **Build:** `cargo build`, with no warning.

5. **Wire the base into the app.** Call `gpui_kit::init(cx)` at start-up, `controls::begin_frame(cx)` at the start of
   the window's render and `controls::end_frame(window, cx)` at its end. `theme::set_source` gives the look the app's
   own appearance; without it, the system's light or dark and frosted glass. The theme names Instrument Sans and
   JetBrains Mono: register them with GPUI's text system, or the system's fonts stand in. The base item's `docs` say
   the same, and each component's page shows it at work.

Adding an item again changes nothing, and a later item reuses the base and the components already there.
`--dry-run` says what would come and writes nothing; `--json` answers with the files, the crates and the number of
texts. The rest of the options are in [Native components in a project made
otherwise](../packages/create-bodyshell/README.md#native-components-in-a-project-made-otherwise).

### Installing a gpui component

[`gpui/`](gpui/registry.json) holds the base item and the 24 base components of
[docs/gui-components.md](../docs/gui-components.md), one file each in `src/controls/`.
`npx create-bodyshell list --stack gpui --components` lists them; each has a page in [`gpui/docs/`](gpui/docs/), which
`npx create-bodyshell show <name> --stack gpui` prints, with what it brings and an example from the gallery.

In a project made by create-bodyshell, every profile already has the base and the 24 components, which belong to the
template's core: `add` reports them as present. The items install into any other Rust project that depends on
`gpui-kit` 0.12 (GPUI and gpui-component in one crate), edition 2024 and Rust 1.100 or newer like the template. From a
new one:

1. **Depend on the toolkit and lock it.** `add` reads its version in `Cargo.lock` and stops when the project does not
   lock it (`E_TOOLKIT_MISSING`) or locks a version other than 0.12.x (`E_TOOLKIT_VERSION`). The dialog and the tooltip
   carry tests that drive them in GPUI's headless window: they need the toolkit's test support, for the tests only.

   ```bash
   cargo new my-app
   cd my-app
   cargo add gpui-kit@0.12.0
   cargo add gpui-kit@0.12.0 --dev --features test-support
   ```

2. **Add the components**, at the root of the project. The base item comes first on its own, then the items each
   component needs:

   ```bash
   npx create-bodyshell add slider dialog --stack gpui                       # from the registry on GitHub
   npx create-bodyshell add slider dialog --registry ../bodyshell/registry/gpui  # from a clone
   ```

   The base brings `src/theme.rs`, `src/accent.rs`, `src/i18n.rs`, `src/controls.rs` with the controls' shared files,
   an empty `locales/fr.toml`, and the crates `serde`, `toml` and `log`. The components go into `src/controls/`, and
   their French texts into `locales/fr.toml`.

3. **Declare the modules** in `src/main.rs` (`pub mod` in a library): `controls`, and the base's `accent`, `i18n` and
   `theme`, which an app uses only in part:

   ```rust
   mod controls;
   #[allow(dead_code)]
   mod accent;
   #[allow(dead_code)]
   mod i18n;
   #[allow(dead_code)]
   mod theme;
   ```

4. **Build:** `cargo build`, with no warning.

5. **Wire the base into the app.** Start it with `gpui_kit::application().with_assets(gpui_kit::assets::AllAssets)`,
   whose icons the controls draw, and call `gpui_kit::init(cx)`. In the window's render, take the palette with
   `theme::Palette::for_window(window, cx)`, call `theme::dress_components(&p, cx)` so that gpui-component's own
   controls wear it, then `controls::begin_frame(window, cx)` before the controls and `controls::end_frame(window, cx)`
   after them; draw `controls::toast_layer` last when the project has toasts. `theme::set_source` gives the app's own
   palette; without it, light or dark as the system is. `accent::set_system` tells where to read the system's accent;
   without it, Fluent's blue. The base item's `docs` say the same, and each component's page shows it at work.

Adding an item again changes nothing. `--dry-run` says what would come and writes nothing; `--json` answers with the
files, the crates and the number of texts.

### Installing a pyside component

[`pyside/`](pyside/registry.json) holds the base item and the 24 base components of
[docs/gui-components.md](../docs/gui-components.md): seven of Qt Quick's controls in the app's style
(`src/{snake}/qml/AppStyle/`: button, check box, select, progress bar, slider, switch, tabs) and the template's QML
components where Qt has none (`src/{snake}/qml/components/`). `npx create-bodyshell list --stack pyside --components`
lists them; each has a page in [`pyside/docs/`](pyside/docs/), with an example from the gallery.

In a project made by create-bodyshell, the core already has the base, the controls of the style, the card and the
confirm dialog; `npx create-bodyshell add toast list` brings the others, which belong to the `gallery` module.

The same items install into a Python project set up with uv that depends on PySide6 6.12 (`pyside6-essentials`, or
`pyside6`, which brings it):

1. **Make the project and lock the toolkit.** `add` reads its version in `uv.lock`:

   ```bash
   uv init --package my-app
   cd my-app
   uv add "pyside6-essentials>=6.12.1,<6.13"
   ```

2. **Add the components**, at the root of the project. The base item comes first:

   ```bash
   npx create-bodyshell add switch toast --stack pyside                         # from the registry on GitHub
   npx create-bodyshell add switch toast --registry ../bodyshell/registry/pyside  # from a clone
   ```

   The files go into the project's package (`src/my_app/`). The base brings `ui.py`, `theme.py` and the palettes,
   `i18n.py` with `locales/en.toml` and `fr.toml`, the `AppStyle` module's `qmldir` and `qml/components/ThemedWindow.qml`.
   A control of the style adds its line to the `qmldir`; a component's texts go into both catalogues.

3. **Wire the base into the app**, as its `docs` say: call `ui.use_style()` before the QML engine loads anything, give
   the engine `ui.expose(engine, theme.Theme(parent=engine), i18n.text_map("en", engine))`, and make the main window a
   `ThemedWindow` (`import "components"` in a QML file of `qml/`). The components read `theme` and `tr`.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing a slint component

[`slint/`](slint/registry.json) holds the base item and the 24 base components of
[docs/gui-components.md](../docs/gui-components.md), one `.slint` file each in `ui/components/`. Each has a page in
[`slint/docs/`](slint/docs/), which `npx create-bodyshell show <name> --stack slint` prints. Every profile of the
template already has them all: in a project it made, `add` reports them as present.

The items install into a Rust project that depends on Slint 1.19.1 exactly (`slint = "=1.19.1"`, locked in
`Cargo.lock`), with `slint-build` at the same version under `[build-dependencies]`:

1. **Add the components**, at the root of the project, the base item first on its own:

   ```bash
   npx create-bodyshell add slider confirm-dialog --stack slint                          # from the registry on GitHub
   npx create-bodyshell add slider confirm-dialog --registry ../bodyshell/registry/slint  # from a clone
   ```

   The base brings `ui/theme.slint`, `ui/components.slint` (which exports every component, one line each),
   `ui/components/focus-ring.slint` and `ui/components/layout.slint`, `src/theme.rs` and `src/i18n.rs`, and the crates
   `serde` and `log`. Its French catalogue is `locales/fr/LC_MESSAGES/<package>.po`, named after the package as Slint
   looks it up; each component's texts are merged into it.

2. **Compile the interface** in `build.rs`, in the Fluent style with the translations bundled:

   ```rust
   fn main() {
       let config = slint_build::CompilerConfiguration::new()
           .with_style("fluent".into())
           .with_bundled_translations("locales")
           .with_default_translation_context(slint_build::DefaultTranslationContext::None);
       slint_build::compile_with_config("ui/app.slint", config).expect("the .slint files compile");
   }
   ```

3. **Write the entry file**, `ui/app.slint`: it imports the components from `components.slint` and exports `Theme` and
   `Colors`, which `src/theme.rs` fills (`import { Theme, Colors } from "theme.slint";` then `export { Theme, Colors }`).

4. **Declare the modules** in `src/main.rs` after `slint::include_modules!();`: `#[allow(dead_code)] mod i18n;` and
   `#[allow(dead_code)] mod theme;`. Once the window is made, give `Theme` its palettes
   (`ui.global::<Theme>().set_light(theme::Palette::light().for_window(false).to_slint())`, the same for `set_dark`, and
   `set_is_dark`); `i18n::select(i18n::Lang::Fr)` shows the French texts.

5. **Build:** `cargo build`, with no warning; `cargo test` checks that every text has its French.

### Installing a zgx component

[`zgx/`](zgx/registry.json) holds the base item and the 24 base components of
[docs/gui-components.md](../docs/gui-components.md), from Zeron's design system in Luau (`ui/ds/`). Each has a page
in [`zgx/docs/`](zgx/docs/), which `npx create-bodyshell show <name> --stack zgx` prints, with what it brings and an
example from the gallery. `ui/ds/components.luau` gathers the base and the components installed: a script takes them
with `local ds = require("@ds/components")`, or each from its file (`require("@ds/button")`).

In a project made by create-bodyshell, every profile already has all 24: they belong to the template's core, and
`add` reports them as present.

The same items install into a Rust app on zgx whose interface is Luau under `ui/`. From a new one:

1. **Set up the app as the template's.** zgx comes from git, pinned by its `rev`: depend on `zgx`, `zgx-desktop` and
   `zgx-script` at that rev, repeat zgx's `[patch.crates-io]` and its optimized `[profile.dev.package."*"]`, and set
   `LUAU_CXXFLAGS = "-DNDEBUG"` in `.cargo/config.toml`, as the template's `Cargo.toml` and `.cargo/config.toml` do.
   Build once, or run `cargo generate-lockfile`: `add` reads zgx's version (0.1.x from 0.1.10) in `Cargo.lock`. The host
   loads `ui/app.luau` with its words:

   ```rust
   let host = ScriptHost::new(&cx.ui.runtime, ui.join("app.luau")).i18n(ui.join("locales"), "en");
   ```

   and `ui/.luaurc` names the design system: `{ "aliases": { "ds": "./ds" } }`.

2. **Add the components**, at the root of the project. The base item comes first on its own, then the items each
   component needs:

   ```bash
   npx create-bodyshell add select dialog --stack zgx                      # from the registry on GitHub
   npx create-bodyshell add select dialog --registry ../bodyshell/registry/zgx  # from a clone
   ```

   The base brings `ui/ds/components.luau` and the files it gathers, Zeron's two themes (`ui/ds/themes/`) and the
   words it shows in `ui/locales/en.json` and `fr.json`. Each component brings its files into `ui/ds/`, its line in
   `ui/ds/components.luau`, and its words, English and French, into the two locale files, merged by key with the
   project's own.

3. **Use them.** The entry calls `require("@ds/components").setup()` before it builds anything, then builds with the
   components. The themes name Geist and Geist Mono: register them with the host (`Application::font`), or the
   system's fonts stand in. A `ui/theme.luau` of the app's own restyles the themes; without one, Zeron's.

Adding an item again changes nothing. zgx's own command line checks the scripts: `cargo build -p zgx-script --bin zgx`,
then `zgx lint ui` and `zgx test ui`.

### Installing a dioxus component

[`dioxus/`](dioxus/registry.json) holds the base item, the 24 base components of
[docs/gui-components.md](../docs/gui-components.md) and the 23 liquid glass components, for Dioxus 0.7.10 and its
desktop renderer. A base component is an `rsx!` file and its style sheet in `src/components/` (`button.rs` and
`button.css`); a glass component is a file in `src/components/glass/` and its part of the glass's engine in
`src/components/glass/js/`, on the stage that `glass-stage` brings. Each has a page in [`dioxus/docs/`](dioxus/docs/),
which `npx create-bodyshell show <name> --stack dioxus` prints, with an example from the gallery.

In a project made by create-bodyshell, every profile already has the 24 base components, which belong to the
template's core; `npx create-bodyshell add glass-switch` brings a glass component, with the stage.

The same items install into a Rust project that depends on Dioxus 0.7.10 exactly, with the features the components
use. From a new one:

1. **Depend on the toolkit and lock it.** `add` reads Dioxus's version in `Cargo.lock`:

   ```bash
   cargo new my-app
   cd my-app
   cargo add dioxus@=0.7.10 --no-default-features --features desktop,macro,html,signals,hooks,launch,document
   ```

2. **Add the components**, at the root of the project. The base item comes first on its own, then the items each
   component needs:

   ```bash
   npx create-bodyshell add select toast --stack dioxus                          # from the registry on GitHub
   npx create-bodyshell add select toast --registry ../bodyshell/registry/dioxus  # from a clone
   ```

   The base brings `src/components/mod.rs` (which declares the components and gathers their style sheets),
   `icons.rs`, `keys.rs` and `layout.rs` beside it, `src/styles/theme.css` (the colours, light on `:root` and dark on
   `:root.dark`) and `src/styles/components.css` (what the components share), `src/i18n.rs` with an empty
   `locales/fr.toml`, and the crates `tokio`, `serde` and `toml`. Each component brings its files, its lines in
   `src/components/mod.rs` and its French texts in `locales/fr.toml`.

3. **Declare the modules** in `src/main.rs`: `mod components;` and, as an app uses only part of it,
   `#[allow(dead_code)] mod i18n;`.

4. **Put the style sheets in the page's head**, and the scripts the glass components need:

   ```rust
   let head = format!("<style>{}{}</style>{}", components::TOKENS, components::style(), components::scripts());
   dioxus::LaunchBuilder::desktop()
       .with_cfg(dioxus::desktop::Config::new().with_custom_head(head))
       .launch(App);
   ```

   The dark colours apply while `<html>` has the `dark` class. `i18n::follow(|| *LANGUAGE.read())`, before the window
   opens, gives the interface its language from a signal of the app; without it, English. With the toast, mount
   `ToastHost {}` once, near the root.

5. **Build:** `cargo build`, with no warning; `cargo test` checks that every text has its French.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing a winui component

[`winui/`](winui/registry.json) holds the base item and the 24 base components of
[docs/gui-components.md](../docs/gui-components.md). Most of them are WinUI's own controls, so an item is a file of
the template only where the template writes one:

- **a control of its own**, XAML and code-behind in `Controls/`: `table` (`DataTable`), `toast` (`ToastHost`) and
  `empty-state` (`EmptyState`), which WinUI lacks;
- **a resource dictionary of the look** the template gives a WinUI control, in `Styles/`, merged by a line of
  `App.xaml`: `button` (`DangerButtonStyle`), `card` (`CardStyle`) and `separator` (`HorizontalSeparatorStyle`,
  `VerticalSeparatorStyle`);
- **no file** for the 18 others (`text-field`, `checkbox`, `select`, `dialog`, `tooltip`…): each is WinUI's own
  control in the base item's theme, so its item brings the base alone, and its page shows the control at work in the
  gallery. `confirm-dialog` also brings `button`, whose danger look its destructive answer takes.

`npx create-bodyshell list --stack winui --components` lists them; each has a page in [`winui/docs/`](winui/docs/),
which `npx create-bodyshell show <name> --stack winui` prints.

In a project made by create-bodyshell, every profile has the base, the button, the card, the separator and the 18
WinUI controls, which belong to the template's core; the `minimal` profile lacks the table, the toast and the empty
state, which belong to its `gallery` module: `npx create-bodyshell add table toast empty-state`.

The items install into any other WinUI 3 project in C#, with `Nullable` and `ImplicitUsings` enabled, that depends on
`Microsoft.WindowsAppSDK` 2.x from 2.7 on (the items accept `[2.7.0,3.0.0)`). From such a project:

1. **Run `add` in the folder of the project file** (`.csproj`). It reads the version of `Microsoft.WindowsAppSDK` the
   project asks for: its `PackageReference`'s `Version`, or, under central package management, the `PackageVersion`
   of the `Directory.Packages.props` above it. It stops when the project does not reference it (`E_TOOLKIT_MISSING`)
   or asks for a version out of that range (`E_TOOLKIT_VERSION`).

2. **Add the components.** The base item comes first on its own, then the items each component needs:

   ```bash
   npx create-bodyshell add table confirm-dialog --stack winui                          # from the registry on GitHub
   npx create-bodyshell add table confirm-dialog --registry ../bodyshell/registry/winui  # from a clone
   ```

   The base brings `Styles/Theme.xaml` (the colours of the light, dark and high contrast themes, and the styles of a
   page), `Services/AccentService.cs`, `Services/Localizer.cs`, `Views/LocalizedPage.cs`, and
   `Strings/en-US/Resources.resw` and `Strings/fr-FR/Resources.resw`, made when the project lacks them. Their C# and
   XAML name the project by its root namespace: the `.csproj`'s `RootNamespace`, else the file's name. A component
   brings its files, its line in `App.xaml` (after `<XamlControlsResources />`) and its texts in both `.resw` files.

3. **Wire the base into the app**, as its docs say: `<ResourceDictionary Source="Styles/Theme.xaml" />` last in
   `App.xaml`'s `ResourceDictionary.MergedDictionaries`, so that its colours replace WinUI's;
   `AccentService.Apply(null)` in `App.OnLaunched` before the window is made, for the accent of Windows (a `#RRGGBB`
   colour for one of the app's own); `Localizer.Current.SetLanguage("auto")` to follow the language of Windows.

4. **Build:** `dotnet build`, with no warning.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing an egui component

[`egui/`](egui/registry.json) holds the base item and the 24 base components of
[docs/gui-components.md](../docs/gui-components.md). A component the template draws itself, or one of egui's widgets
it gives keys egui lacks (the drop-down list, the slider), is a file in `src/widgets/`; `checkbox`, `separator` and
`collapsible` are egui's own widgets in the base item's theme, so their items bring the base alone, and `textarea` is
egui's multi-line `TextEdit` in the text field's `field`, so it brings `text-field`.
`npx create-bodyshell list --stack egui --components` lists them; each has a page in [`egui/docs/`](egui/docs/), which
`npx create-bodyshell show <name> --stack egui` prints, with what it brings and an example from the gallery.

In a project made by create-bodyshell, every profile already has the base and the 24 components, which belong to the
template's core: `add` reports them as present. The items install into any other Rust project that depends on eframe
0.38.0 exactly (egui comes with it), edition 2024 and Rust 1.95 or newer like the template. From a new one:

1. **Depend on the toolkit and lock it.** `add` reads eframe's version in `Cargo.lock` and stops when the project does
   not lock it (`E_TOOLKIT_MISSING`) or locks another version (`E_TOOLKIT_VERSION`). The components carry tests that
   drive them without a window: they need egui's harness, for the tests only.

   ```bash
   cargo new my-app
   cd my-app
   cargo add eframe@=0.38.0
   cargo add egui_kittest@=0.38.0 --dev --features eframe
   ```

2. **Add the components**, at the root of the project. The base item comes first on its own, then the items each
   component needs:

   ```bash
   npx create-bodyshell add select table --stack egui                         # from the registry on GitHub
   npx create-bodyshell add select table --registry ../bodyshell/registry/egui  # from a clone
   ```

   The base brings `src/theme.rs` (the palette in light and dark, the accent's shades, egui's style), `src/icons.rs`,
   `src/i18n.rs` with an empty `locales/fr.toml`, `src/widgets.rs` with the widgets' shared pieces beside it in
   `src/widgets/` (a page's titles, the tones, a group of choices the arrows move through, whether the system asks for
   less motion), and the crates `toml` and `log`. Each component brings its file in `src/widgets/`, its lines in
   `src/widgets.rs` and its French texts in `locales/fr.toml`; the table brings the crate `egui_extras`.

3. **Declare the modules** in `src/main.rs` (`pub mod` in a library): `widgets`, and the base's `i18n`, `icons` and
   `theme`, which an app uses only in part:

   ```rust
   mod widgets;
   #[allow(dead_code)]
   mod i18n;
   #[allow(dead_code)]
   mod icons;
   #[allow(dead_code)]
   mod theme;
   ```

4. **Build:** `cargo build`, with no warning; `cargo test` drives the components and checks that every text has its
   French.

5. **Wire the base into the app.** Once eframe has made the context, call
   `theme::apply(ctx, egui::ThemePreference::System, None)` so that egui's own widgets wear the palette in both modes
   (a colour for the accent instead of `None`, `Light` or `Dark` to choose the mode), and draw each frame with
   `theme::Look::current(ctx, accent)`, which every component takes. `i18n::set(i18n::Lang::Fr)` shows the French
   texts. The base item's `docs` say the same, and each component's page shows it at work.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing a flutter component

[`flutter/`](flutter/registry.json) holds the base item and 25 components: the 24 base components of
[docs/gui-components.md](../docs/gui-components.md) and `keyboard-selection`, which the tabs, the list and the table
share. Most of them are Material's own widgets, so an item is a file of the template only where the template writes
one:

- **a widget of its own**, in `lib/widgets/` with its test in `test/`: `confirm-dialog` (`showConfirmDialog`), `toast`
  (`showToast`), `alert` (`InlineAlert`), `empty-state` (`EmptyState`), `tooltip` (`FocusTooltip`), `table`
  (`ScrollingTable`) and `keyboard-selection` (`KeyboardSelection`), which `tabs` and `list` bring;
- **no file** for the 16 others (`button`, `text-field`, `checkbox`, `select`, `dialog`…): each is Material's own
  widget in the base item's theme, so its item brings the base alone, and its page shows the widget at work in the
  gallery.

The widgets take their texts as parameters, so no item brings a text. `npx create-bodyshell list --stack flutter
--components` lists them; each has a page in [`flutter/docs/`](flutter/docs/), which
`npx create-bodyshell show <name> --stack flutter` prints.

In a project made by create-bodyshell, every profile has the base and the 16 Material widgets, which belong to the
template's core; the `minimal` profile lacks the others, which belong to its `gallery` module:
`npx create-bodyshell add toast table`.

The items install into any other Flutter app on Dart 3.11 or newer (the items accept `^3.11.4`, the Dart of Flutter
3.41.6). From one that `flutter create` made:

1. **Run `add` at the root of the package**, where its `pubspec.yaml` is. It reads the Dart SDK that `pubspec.yaml`'s
   `environment` asks for (`sdk: ^3.11.4`), by the lowest version its constraint takes, and stops when there is none
   (`E_TOOLKIT_MISSING`) or when the items do not accept it (`E_TOOLKIT_VERSION`).

2. **Add the components.** The base item comes first on its own, then the items each component needs:

   ```bash
   npx create-bodyshell add table confirm-dialog --stack flutter                          # from the registry on GitHub
   npx create-bodyshell add table confirm-dialog --registry ../bodyshell/registry/flutter  # from a clone
   ```

   The base brings `lib/theme/app_theme.dart`: `buildTheme`, the colour scheme of the default accent (`AppColors`)
   and the success and warning colours Material lacks (`StatusColors`). A component brings its widget into
   `lib/widgets/` and its test into `test/`, which imports the package by the name `pubspec.yaml` gives it
   (`package:<name>/widgets/toast.dart`).

3. **Wire the base into the app**, as its docs say: `theme: buildTheme(seed: AppColors.seed, brightness:
   Brightness.light)` and `darkTheme:` the same in `Brightness.dark`, or any other accent as the seed. Material's own
   texts (the Cancel of a dialog) come in the app's language once `MaterialApp` has `flutter_localizations`'
   `GlobalMaterialLocalizations.delegates` and the app's `supportedLocales`.

4. **Check:** `flutter analyze`, with no issue, and `flutter test`.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing an avalonia component

[`avalonia/`](avalonia/registry.json) holds the base item and the 24 base components of
[docs/gui-components.md](../docs/gui-components.md). Most of them are Avalonia's own controls, so an item is a file of
the template only where the template writes one:

- **a control of its own**, AXAML and code-behind, or C# alone: `dialog` (`Views/AppDialog`), `confirm-dialog`
  (`Views/ConfirmDialog`), `toast` (`Controls/Toast`, with the style of its card), `alert`, `spinner`, `empty-state`,
  `table` (`TableSort` and `TableKeyboard` beside Avalonia's `TableView`, with its style), `radio-group`
  (`RadioGroup`, the arrows in a group of `RadioButton`s) and `tooltip` (`FocusToolTip`, a tooltip on keyboard focus);
- **a style of the look** the template gives an Avalonia control, in `Styles/` (`Button.axaml`, `Card.axaml`,
  `Select.axaml`…), included by a line of `App.axaml` after the base's theme: `button`, `checkbox`, `switch`, `select`,
  `slider`, `tabs`, `list`, `progress-bar`, `badge`, `card`, `separator` and `collapsible`;
- **no file** for `text-field`, `textarea` and `dropdown-menu`: Avalonia's `TextBox` and `MenuFlyout` in the base
  item's theme, so their item brings the base alone, and their page shows the control at work in the gallery.

`npx create-bodyshell list --stack avalonia --components` lists them; each has a page in
[`avalonia/docs/`](avalonia/docs/), which `npx create-bodyshell show <name> --stack avalonia` prints.

In a project made by create-bodyshell, every profile has the base and the 15 components that belong to the template's
core (the styles and the controls with no file); the `minimal` and `files` profiles lack the nine that belong to its
`gallery` module: `npx create-bodyshell add table toast confirm-dialog`. A component brings the texts it shows, not
the gallery's page.

The items install into any other Avalonia project in C#, with `Nullable` and `ImplicitUsings` enabled, that depends on
`Avalonia` 12 from 12.1.4 on (the items accept `[12.1.4,13.0.0)`; the table needs Avalonia's `TableView`, new in 12.1),
with the Fluent theme. From such a project:

1. **Run `add` in the folder of the project file** (`.csproj`). It reads the version of `Avalonia` the project asks
   for: its `PackageReference`'s `Version`, or, under central package management, the `PackageVersion` of the
   `Directory.Packages.props` above it, and a property it names (`$(AvaloniaVersion)`, as Avalonia's own templates
   write it) from either file. It stops when the project does not reference it (`E_TOOLKIT_MISSING`) or asks for a
   version out of that range (`E_TOOLKIT_VERSION`).

2. **Put the base's theme into `App.axaml` first**: `<ResourceInclude Source="avares://<assembly>/Styles/Icons.axaml" />`
   in a `ResourceDictionary`'s `MergedDictionaries` of `Application.Resources`, and
   `<StyleInclude Source="avares://<assembly>/Styles/Soft.axaml" />` after `<FluentTheme />` in `Application.Styles`.
   Each component's line goes right after the theme's, so that its look comes after what every control shares; an
   `App.axaml` without it would get the components' lines at its end. The assembly's name must be the root namespace
   (as it is when the `.csproj` sets neither), and the project file must embed the assets:
   `<AvaloniaResource Include="Assets\**" />`.

3. **Add the components.** The base item comes first on its own, then the items each component needs:

   ```bash
   npx create-bodyshell add table confirm-dialog --stack avalonia                             # from the registry on GitHub
   npx create-bodyshell add table confirm-dialog --registry ../bodyshell/registry/avalonia    # from a clone
   ```

   The base brings `Styles/Soft.axaml` (the colours of the light and dark themes, and what every control shares: windows
   and text, the springy press of every button, text boxes and their errors), `Styles/Icons.axaml`,
   `Services/Localizer.cs`, `Services/Motion.cs` (reduced motion), `Services/UiZoom.cs` (the window zoom),
   `Services/AppLog.cs`, and `Assets/i18n/en.json` and `fr.json`, made when the project lacks them. Their C# and AXAML
   name the project by its root namespace: the `.csproj`'s `RootNamespace`, else the file's name. A component brings
   its files, its line in `App.axaml` and its texts, each under its whole key, in `Assets/i18n/en.json` and `fr.json`
   (the confirm dialog's sample texts in `gallery.en.json` and `gallery.fr.json`, as in the template).

4. **Wire the base into the app**, as its docs say: a `Localizer` attached in `App.OnFrameworkInitializationCompleted`
   before the main window is made (`Attach(this)`, then `SetLanguage("auto")` to follow the system's language), which
   publishes the texts as `{DynamicResource some.key}`; `Motion.Track(this)` and `UiZoom.Track(this)` in each window's
   constructor, so that it follows reduced motion and the zoom.

5. **Build:** `dotnet build`, with no warning.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing a ratatui component

[`ratatui/`](ratatui/registry.json) holds the base item and 25 components, for a terminal app on Ratatui 0.30 and
crossterm:

- **the 12 base components**, in `src/components/`: the nine of [docs/tui-shell.md](../docs/tui-shell.md) (`list`,
  `table`, `text-field`, `checkbox`, `tabs`, `dialog`, `progress-bar`, `spinner` and `toast`) and the `button`,
  `radio-group` and `select` of the Appearance page;
- **the 11 components of the Agent page**, in `src/agent/`: `conversation`, `message`, `composer`, `status-line`,
  `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff` and `code-block`;
- **`agent-model`**, the conversation as plain data with the pure function that applies an event to it, the `Source` a
  real agent implements and what the agent components draw with, which they all need, and **`agent-demo`**, a `Source`
  that plays a sample exchange.

`npx create-bodyshell list --stack ratatui --components` lists them; each has a page in [`ratatui/docs/`](ratatui/docs/),
which `npx create-bodyshell show <name> --stack ratatui` prints.

In a project made by create-bodyshell, every profile already has the base and the 12 base components, which belong to
the template's core: `add` reports them as present. The `minimal` profile lacks the agent components, which belong to
its `agents` module: `npx create-bodyshell add conversation composer status-line` brings them, the components they need
and their French texts, without the Agent page, and declares `mod agent;` in `src/main.rs`.

The items install into any other Rust project that depends on Ratatui 0.30 (the items accept 0.30.x from 0.30.2),
edition 2024 and Rust 1.88 or newer like the template. From a new one:

1. **Depend on the toolkit and lock it.** `add` reads Ratatui's version in `Cargo.lock` and stops when the project does
   not lock it (`E_TOOLKIT_MISSING`) or locks another version (`E_TOOLKIT_VERSION`). The components read keys from
   crossterm, which Ratatui's default features bring (`ratatui::crossterm`):

   ```bash
   cargo new my-app
   cd my-app
   cargo add ratatui@0.30.2
   ```

2. **Add the components**, at the root of the project. The base item comes first on its own, then the items each
   component needs:

   ```bash
   npx create-bodyshell add list conversation --stack ratatui                           # from the registry on GitHub
   npx create-bodyshell add list conversation --registry ../bodyshell/registry/ratatui  # from a clone
   ```

   The base brings `src/theme.rs` (the palette in light and dark, its 256-colour, 16-colour and `NO_COLOR` fallbacks,
   the styles drawn with it), `src/symbols.rs` (Unicode and ASCII), `src/text.rs` (widths, wrapping and cutting in
   terminal columns), `src/i18n.rs` with an empty `locales/fr.toml`, `src/components/mod.rs` (the keys the components
   share and the tests' helpers), and the crate `toml`. A base component brings its file in `src/components/` and its
   line in `src/components/mod.rs`; an agent component brings its file in `src/agent/`, its line in `src/agent/mod.rs`,
   the symbols it draws in `src/symbols.rs` and its French texts in `locales/fr.toml`.

3. **Declare the modules** in `src/main.rs` (`pub mod` in a library): `components`, the base's `i18n`, `symbols`,
   `text` and `theme`, which an app uses only in part, and `agent` once an agent component is there:

   ```rust
   mod components;
   #[allow(dead_code)]
   mod i18n;
   #[allow(dead_code)]
   mod symbols;
   #[allow(dead_code)]
   mod text;
   #[allow(dead_code)]
   mod theme;
   #[allow(dead_code)]
   mod agent; // with an agent component (src/agent/mod.rs)
   ```

4. **Build:** `cargo build`, with no warning; `cargo test` draws the components on Ratatui's `TestBackend` and checks
   that every text has its French.

5. **Wire the base into the app.** Make the theme with `theme::Theme::new(dark, depth, ascii)`: light or dark, the
   terminal's colour depth (`theme::ColorDepth`: `TrueColor` when `COLORTERM` is `truecolor` or `24bit`, `Ansi256` when
   `TERM` holds `256`, `NoColor` when `NO_COLOR` is set, else `Ansi16`) and ASCII symbols for a terminal without
   Unicode. Each component draws with that theme and takes the keys that concern it through `handle`.
   `i18n::set(i18n::Lang::Fr)` shows the French texts. The agent components draw an `agent::events::Conversation`,
   which `Conversation::apply` changes as an agent's events arrive. The base item's `docs` say the same.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing a terminalgui component

[`terminalgui/`](terminalgui/registry.json) holds the base item and 27 components, for a terminal app in C# on .NET 10
and Terminal.Gui 2.6:

- **the 14 base components**, in `Components/`: the nine of [docs/tui-shell.md](../docs/tui-shell.md) (`list`, `table`,
  `text-field`, `checkbox`, `tabs`, `dialog`, `progress-bar`, `spinner` and `toast`), the `button`, `radio-group` and
  `select` of the Appearance page, the `card` of Home and `setting-row`, a row of a settings page;
- **the 11 components of the Agent page**, in `Agents/Components/`: `conversation`, `message`, `composer`,
  `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff` and `code-block`;
- **`agent-model`**, in `Agents/`: the conversation as records with `Events.Apply`, the pure function that applies an
  event to it, the `IAgentSource` a real agent implements and the `AgentSession` around it, the clocks, the state marks
  and the styled lines the components draw, which they all need; and **`agent-demo`**, an `IAgentSource` that plays a
  sample exchange.

`npx create-bodyshell list --stack terminalgui --components` lists them; each has a page in
[`terminalgui/docs/`](terminalgui/docs/), which `npx create-bodyshell show <name> --stack terminalgui` prints.

In a project made by create-bodyshell, every profile already has the base and the 14 base components, which belong to
the template's core: `add` reports them as present. The `minimal` profile lacks the agent components, which belong to
its `agents` module: `npx create-bodyshell add conversation composer status-line` brings them, the components they need
and their texts in `Locales/agents.en.json` and `agents.fr.json`, without the Agent page.

The items install into any other C# project on .NET 10, with `Nullable` and `ImplicitUsings` enabled, that depends on
Terminal.Gui 2.6 (the items accept `[2.6.0,2.7.0)`: Terminal.Gui's 2.x versions change its API). From one that
`dotnet new console` made:

1. **Depend on the toolkit and embed the base's files.** `add` reads the version of `Terminal.Gui` the project asks for:
   its `PackageReference`'s `Version`, or, under central package management, the `PackageVersion` of the
   `Directory.Packages.props` above it. It stops when the project does not reference it (`E_TOOLKIT_MISSING`) or asks
   for a version out of that range (`E_TOOLKIT_VERSION`). The palettes and the texts travel inside the app, under the
   name of their file, which the project file says:

   ```xml
   <ItemGroup>
     <PackageReference Include="Terminal.Gui" Version="2.6.0" />
   </ItemGroup>
   <ItemGroup>
     <EmbeddedResource Include="Theming\*.json" LogicalName="Theming/%(Filename)%(Extension)" WithCulture="false" />
     <EmbeddedResource Include="Locales\*.json" LogicalName="Locales/%(Filename)%(Extension)" WithCulture="false" />
   </ItemGroup>
   ```

2. **Add the components**, in the folder of the project file (`.csproj`). The base item comes first on its own, then
   the items each component needs:

   ```bash
   npx create-bodyshell add list conversation --stack terminalgui                               # from the registry on GitHub
   npx create-bodyshell add list conversation --registry ../bodyshell/registry/terminalgui      # from a clone
   ```

   The base brings `Theming/Theme.cs` (the attributes and Terminal.Gui schemes drawn with the palette),
   `Theming/Palette.cs` with `light.json` and `dark.json` (the palette in light and dark, and its 16-colour and
   `NO_COLOR` fallbacks), `Theming/Symbols.cs` (Unicode and ASCII, and the glyphs Terminal.Gui's own views draw with),
   `Platform/ColorDepth.cs`, `Localization/I18n.cs` with an empty `Locales/en.json` and `fr.json`, and in
   `Components/` what the components share: `Controls.cs` (the boxes, the kinds of control and the layout they take
   part in), `TextTools.cs` (widths, wrapping and cutting in terminal columns, the keys) and `Paragraph.cs` (wrapped
   text and rules). Their C# names the project by its root namespace: the `.csproj`'s `RootNamespace`, else the file's
   name. A component brings its file, and an agent component its texts, each under its whole key, in
   `Locales/agents.en.json` and `agents.fr.json`.

3. **Wire the base into the app.** Make the theme with `new Theme(dark, depth, ascii)`: dark or light, the terminal's
   colour depth (`ColorDepth`: `TrueColor` when `COLORTERM` is `truecolor` or `24bit` or `WT_SESSION` is set, `Ansi256`
   when `TERM` holds `256`, `NoColor` when `NO_COLOR` is set, else `Ansi16`) and ASCII symbols for a terminal without
   Unicode. Then `theme.Symbols.Apply()` hands its glyphs to Terminal.Gui's views, the driver's `Force16Colors` takes
   `theme.Force16Colors`, and the top view takes `theme.Page.Scheme`; every component draws with that theme and takes
   the keys that concern it. `I18n.Current = Language.French` shows the French texts. The agent components draw a
   `Chat`, which `Events.Apply` changes as an agent's events arrive, or which an `AgentSession` keeps. The base item's
   `docs` say the same.

4. **Build:** `dotnet build`, with no warning.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing a textual component

[`textual/`](textual/registry.json) holds the base item and 25 components, for a terminal app in Python on Textual 8.2:

- **the 12 base components**, in `src/{snake}/components/`: the nine of [docs/tui-shell.md](../docs/tui-shell.md)
  (`list`, `table`, `text-field`, `checkbox`, `tabs`, `dialog`, `progress-bar`, `spinner` and `toast`) and the
  `button`, `radio-group` and `select` of the Appearance page;
- **the 11 components of the Agent page**, in `src/{snake}/agents/`: `conversation`, `message`, `composer`,
  `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff` and `code-block`;
- **`agent-model`**, the conversation as plain data with the pure function that applies an event to it, the
  `AgentSource` a real agent implements, the session that joins them on a clock, and what the agent components draw
  with, which they all need, and **`agent-demo`**, an `AgentSource` that plays a sample exchange.

`npx create-bodyshell list --stack textual --components` lists them; each has a page in
[`textual/docs/`](textual/docs/), which `npx create-bodyshell show <name> --stack textual` prints.

In a project made by create-bodyshell, every profile already has the base and the 12 base components, which belong to
the template's core: `add` reports them as present. The `minimal` profile lacks the agent components, which belong to
its `agents` module: `npx create-bodyshell add conversation composer status-line` brings them, the components they need
and their texts, without the Agent page, and loads their stylesheet in `app.py`.

The items install into any other Python project set up with uv that depends on Textual 8.2 (the items accept 8.2.x
from 8.2.8), on Python 3.12 or newer like the template. From a new one:

1. **Make the project and lock the toolkit.** `add` reads Textual's version in `uv.lock` and stops when the project
   does not lock it (`E_TOOLKIT_MISSING`) or locks another version (`E_TOOLKIT_VERSION`):

   ```bash
   uv init --package my-app
   cd my-app
   uv add "textual>=8.2.8,<8.3"
   ```

2. **Add the components**, at the root of the project. The base item comes first on its own, then the items each
   component needs:

   ```bash
   npx create-bodyshell add list conversation --stack textual                           # from the registry on GitHub
   npx create-bodyshell add list conversation --registry ../bodyshell/registry/textual  # from a clone
   ```

   The files go into the project's package (`src/my_app/`). The base brings `theme.py` with the palettes
   (`palette/light.json` and `dark.json`, with their 256-colour and 16-colour fallbacks), `symbols.py` (Unicode and
   ASCII), `i18n.py` with `locales/en.toml` and `fr.toml`, and the `components` package with its stylesheet
   (`components.tcss`) and the type of the keys the components tell a status bar (`hints.py`). A base component brings
   its module in `components/`, its import in `components/__init__.py`, its rules in `components.tcss` and the texts of
   its keys; an agent component brings its module in `agents/`, its import in `agents/__init__.py`, its rules in
   `agents/agents.tcss` and its texts in both catalogues.

3. **Wire the base into the app.** Register the themes (`for each in theme.all_themes(): self.register_theme(each)`)
   and choose one with `theme.theme_name(mode, ansi)`: `dark` or `light`, and `ansi` for a 16-colour terminal or
   `NO_COLOR` (then give `App.__init__` `ansi_color=True`). Load `components.STYLESHEET` in `CSS_PATH`, and
   `agents.STYLESHEET` after it once an agent component is there. Give the app a `symbols` attribute, `symbols.UNICODE`
   or `symbols.ASCII` for a terminal without Unicode, with the class `-ascii` on the app for ASCII boxes and
   `symbols.use_scrollbar_symbols(...)`. In 256 colours, `theme.Xterm256()` among `get_line_filters()` draws the
   palette's own xterm colours; in 16 colours, `theme.ReverseSelection()` first shows a selection in reverse video.
   `i18n.set_language("fr")` shows the French texts. A component's `HINTS` name the keys of the texts a status bar
   shows (`i18n.t(key)`); the agent components draw an `agents.events.Chat`, which `agents.events.apply` changes as an
   agent's events arrive. The base item's `docs` say the same.

4. **Test:** `uv run pytest`. The components draw in Textual's own test harness (`App.run_test`), as
   `scripts/native-registry/textual/test_registry_items.py` shows.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing a bubbletea component

[`bubbletea/`](bubbletea/registry.json) holds the base item and 22 components, for a terminal app in Go on Bubble Tea
2, Bubbles and Lip Gloss:

- **the nine base components** of [docs/tui-shell.md](../docs/tui-shell.md), in `internal/components/`: `list`,
  `table`, `text-field`, `checkbox`, `tabs`, `dialog`, `progress-bar`, `spinner` and `toast`;
- **the 11 components of the Agent page**, in `internal/agent/`: `conversation`, `message`, `composer`,
  `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff` and `code-block`;
- **`agent-model`**, the conversation as plain data with `Apply`, the pure function that applies an event to it, the
  `Source` a real agent implements, the clocks and the `Look` the agent components draw with, which they all need, and
  **`agent-demo`**, a `Source` that plays a sample exchange.

`npx create-bodyshell list --stack bubbletea --components` lists them; each has a page in
[`bubbletea/docs/`](bubbletea/docs/), which `npx create-bodyshell show <name> --stack bubbletea` prints.

In a project made by create-bodyshell, every profile already has the base, the `dialog` and the `toast`, which belong
to the template's core: `add` reports them as present. The other base components belong to its `gallery` module and
the agent components to its `agents` module: `npx create-bodyshell add list table` brings two of the first into a
`minimal` or an `agent` project, and `npx create-bodyshell add conversation composer status-line` the second into a
`minimal` one, with the components they need, their texts and the modules `go.mod` requires for them, without the
Components page or the Agent page.

The items install into any other Go module that requires Bubble Tea 2 (`charm.land/bubbletea/v2`; the items accept
v2.x from v2.2.0), on Go 1.26 or newer like the template. From a new one:

1. **Make the module and require the toolkit.** `add` reads Bubble Tea's version in `go.mod` and stops when the
   module does not require it (`E_TOOLKIT_MISSING`) or requires a version the items do not accept
   (`E_TOOLKIT_VERSION`):

   ```bash
   mkdir my-app && cd my-app
   go mod init example.com/my-app
   go get charm.land/bubbletea/v2@v2.2.0
   ```

2. **Add the components**, at the root of the module. The base item comes first on its own, then the items each
   component needs:

   ```bash
   npx create-bodyshell add list conversation --stack bubbletea                           # from the registry on GitHub
   npx create-bodyshell add list conversation --registry ../bodyshell/registry/bubbletea  # from a clone
   ```

   The base brings `internal/theme` (the palette in light and dark from `light.json` and `dark.json`, its 256-colour,
   16-colour and `NO_COLOR` fallbacks, the Lip Gloss styles drawn with it, the Unicode and ASCII symbols),
   `internal/i18n` (the translation code, with empty `locales/en.json` and `fr.json`) and, in `internal/components`,
   text measured in terminal cells (`text.go`), the frame boxes are drawn with (`frame.go`) and the tests' helpers. It
   requires Lip Gloss, `colorprofile`, `x/ansi` and `golang.org/x/sys` in `go.mod`. A component brings its file and
   its test; one drawn on Bubbles (`list`, `table`, `text-field`, `progress-bar`, `spinner`, `composer`) requires
   `charm.land/bubbles/v2`; an agent component brings its texts in `internal/i18n/locales/agents.en.json` and
   `agents.fr.json`. Every file imports the others by the module's path, as `go.mod` names it.

3. **Require what the new modules need:** `go mod tidy`, which also writes `go.sum`.

4. **Build and test:** `go build ./...` and `go vet ./...`, then `go test ./...`, which draws each component and
   checks that both languages hold the same keys.

5. **Wire the base into the app.** Make the theme with `theme.New(dark, depth, theme.SymbolsFor(ascii))`: light or
   dark, the terminal's colour depth (`theme.DetectDepth(os.LookupEnv)`: `TrueColor` when `COLORTERM` is `truecolor`
   or `24bit` or `WT_SESSION` is set, `ANSI256` when `TERM` holds `256`, `NoColor` when `NO_COLOR` is set, else
   `ANSI16`) and ASCII symbols for a terminal without Unicode; give the program `depth.Profile()` as its colour
   profile, so that Bubble Tea draws the colours as chosen. A component keeps its own state, takes the keys its owner
   gives it (`HandleKey`, `Update`) and returns its lines (`View`), which your model lays out. `i18n.For(i18n.FR)`
   gives the French texts. The agent components draw an `agent.Conversation` with an `agent.Look` (the theme, the
   texts and the time); `agent.Apply` changes the conversation as an agent's events arrive. The base item's `docs`
   say the same.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing an ink component

[`ink/`](ink/registry.json) holds the base item and 25 components, for a terminal app in TypeScript on Ink 8 and
React 19:

- **the 12 base components**, in `src/components/`: the nine of [docs/tui-shell.md](../docs/tui-shell.md)
  (`list`, `table`, `text-field`, `checkbox`, `tabs`, `dialog`, `progress-bar`, `spinner` and `toast`) and the
  `button`, `radio-group` and `select` of the Appearance page;
- **the 11 components of the Agent page**, in `src/agent/components/`: `conversation`, `message`, `composer`,
  `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff` and `code-block`;
- **`agent-model`**, in `src/agent/`: the conversation as plain data with the pure function that applies an event to
  it, the `AgentSource` a real agent implements, the session that joins them on a clock, and what the agent components
  draw with, which all of them but the composer need, and **`agent-demo`**, an `AgentSource` that plays a sample
  exchange.

`npx create-bodyshell list --stack ink --components` lists them; each has a page in
[`ink/docs/`](ink/docs/), which `npx create-bodyshell show <name> --stack ink` prints.

In a project made by create-bodyshell, every profile already has the base and the 12 base components, which belong to
the template's core: `add` reports them as present. The `minimal` profile lacks the agent components, which belong to
its `agents` module: `npx create-bodyshell add conversation composer status-line` brings them, the components they need
and their texts in both catalogues, without the Agent page.

The items install into any other Node package in TypeScript that depends on Ink 8 (the items accept `^8.0.0`), on
Node.js 22.12 or newer like the template. From a new one:

1. **Make the package and ask for the toolkit.** `add` reads the range `package.json` gives Ink, takes the lowest
   version of that range, and stops when the package does not name Ink (`E_TOOLKIT_MISSING`) or asks for a version the
   items do not accept (`E_TOOLKIT_VERSION`):

   ```bash
   mkdir my-app && cd my-app
   npm init -y
   npm pkg set type=module
   npm install "ink@^8.0.0"
   npm install --save-dev typescript @types/node @types/react
   ```

   Give `tsconfig.json` what the components are written for: `"module": "nodenext"`, `"jsx": "react-jsx"` and
   `"resolveJsonModule": true` (the theme imports its palettes, which are JSON files). The template's
   [`tsconfig.json`](../templates/ink/tsconfig.json) is a good start: the components compile under its strict options.

2. **Add the components**, at the root of the package. A `package.json` alone does not say that a Node project takes
   native items (a web project takes its components with shadcn), so name the registry: `--stack ink`, or `--registry`
   with a folder or an address. The base item comes first on its own, then the items each component needs:

   ```bash
   npx create-bodyshell add list conversation --stack ink                           # from the registry on GitHub
   npx create-bodyshell add list conversation --registry ../bodyshell/registry/ink  # from a clone
   npm install                                                                      # React, which the base item added
   ```

   The base brings `src/ui.tsx` (the context the components read, a text in a colour of the palette, a framed box),
   `src/theme/palette.ts` with the palettes (`light.json` and `dark.json`, with their 256-colour values; the 16-colour
   fallback is in the code), `src/theme/symbols.ts` (Unicode and ASCII) and `src/i18n/` (`index.ts`, and the
   catalogues `en.ts` and `fr.ts`); it adds `react` to the `dependencies` of `package.json`, and `add` says so. A base
   component brings its file in `src/components/`; an agent component brings its file in `src/agent/components/` and
   its texts, one a line, in the objects of `en.ts` and `fr.ts`.

3. **Wire the base into the app.** Around the app, give the components what they draw with:

   ```tsx
   <UiContext.Provider value={{ theme: makeTheme(mode, depth), sym: UNICODE, t: translator(language), language }}>
     <App />
   </UiContext.Provider>
   ```

   `mode` is `dark` or `light`; `depth` is `truecolor`, `256`, `16`, or `none` when `NO_COLOR` is set; `ASCII` stands
   in for `UNICODE` in a terminal without Unicode; `language` is `en` or `fr`. A component takes the keys only while
   its `focused` property is true: the app says which one has the focus. The app's own texts go into `en.ts` and
   `fr.ts`, one a line, and `fr.ts` must have the keys of `en.ts`, which the compiler checks. The agent components
   draw a `Conversation` (`src/agent/events.ts`), which `applyEvent` changes as an agent's events arrive;
   `<AgentSession source={…}>` keeps one for the app and `useAgentSession()` reads it. The base item's `docs` say the
   same.

4. **Test:** `npm test`, with Ink's test terminal (`ink-testing-library`), as
   `scripts/native-registry/ink/wired/test/showcase.test.tsx` does for every component.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce; the JSON answer says
`"reinstall": true` when `package.json` gained a package.

### Installing an opentui component

[`opentui/`](opentui/registry.json) holds the base item and 25 components, for a terminal app in TypeScript on
OpenTUI 0.9 and React 19, run by Bun:

- **the 12 base components**, in `src/components/`: the nine of [docs/tui-shell.md](../docs/tui-shell.md)
  (`list`, `table`, `text-field`, `checkbox`, `tabs`, `dialog`, `progress-bar`, `spinner` and `toast`) and the
  `button`, `radio-group` and `select` of the Appearance page;
- **the 11 components of the Agent page**, in `src/agent/components/`: `conversation`, `message`, `composer`,
  `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff` and `code-block`;
- **`agent-model`**, in `src/agent/`: the conversation as plain data with the pure function that applies an event to
  it, the `AgentSource` a real agent implements, the session that joins them on the renderer's clock, and what the
  agent components draw with, which all of them but the composer need, and **`agent-demo`**, an `AgentSource` that
  plays a sample exchange.

`npx create-bodyshell list --stack opentui --components` lists them; each has a page in
[`opentui/docs/`](opentui/docs/), which `npx create-bodyshell show <name> --stack opentui` prints.

In a project made by create-bodyshell, every profile already has the base and the 12 base components, which belong to
the template's core: `add` reports them as present. The `minimal` profile lacks the agent components, which belong to
its `agents` module: `npx create-bodyshell add conversation composer status-line` brings them, the components they need
and their texts in both catalogues, without the Agent page.

The items install into any other Bun package in TypeScript that depends on OpenTUI 0.9.13 (`@opentui/core`; the items
accept that version only, since OpenTUI's API still moves), on Bun 1.3.14 or newer like the template. From a new one:

1. **Make the package and ask for the toolkit.** `add` reads the range `package.json` gives `@opentui/core`, takes
   the lowest version of that range, and stops when the package does not name it (`E_TOOLKIT_MISSING`) or asks for a
   version the items do not accept (`E_TOOLKIT_VERSION`):

   ```bash
   mkdir my-app && cd my-app
   bun init -y
   bun add "@opentui/core@0.9.13"
   bun add --dev typescript @types/react
   ```

   Give `tsconfig.json` what the components are written for: `"moduleResolution": "bundler"`, `"jsx": "react-jsx"`,
   `"jsxImportSource": "@opentui/react"`, `"allowImportingTsExtensions": true` (the components import `./ui.tsx`,
   which Bun runs as it is) and `"resolveJsonModule": true` (the theme imports its palettes, which are JSON files).
   The template's [`tsconfig.json`](../templates/opentui/tsconfig.json) is a good start: the components type-check
   under its strict options.

2. **Add the components**, at the root of the package. A `package.json` alone does not say that a project takes
   native items (a web project takes its components with shadcn), so name the registry: `--stack opentui`, or
   `--registry` with a folder or an address. The base item comes first on its own, then the items each component
   needs:

   ```bash
   npx create-bodyshell add list conversation --stack opentui                               # from the registry on GitHub
   npx create-bodyshell add list conversation --registry ../bodyshell/registry/opentui      # from a clone
   bun install                                                                              # what the base item added
   ```

   The base brings `src/ui.tsx` (the context the components read, a text in a colour of the palette, a framed box, a
   rule), `src/keys.ts` (the keys a component reads while it has the focus), `src/theme/palette.ts` with the palettes
   (`light.json` and `dark.json`, with their 256-colour values; the 16-colour fallback is in the code),
   `src/theme/symbols.ts` (Unicode and ASCII) and `src/i18n/` (`index.ts`, and the catalogues `en.ts` and `fr.ts`);
   it adds `@opentui/react` and `react` to the `dependencies` of `package.json`, and `add` says so, with the command
   that installs them (`bun install` in a project on Bun). A base component brings its file in `src/components/`; an
   agent component brings its file in `src/agent/components/` and its texts, one a line, in the objects of `en.ts`
   and `fr.ts`.

3. **Wire the base into the app.** Inside OpenTUI's React renderer (`createRoot(renderer)` from `@opentui/react`),
   give the components what they draw with:

   ```tsx
   <UiContext.Provider value={{ theme: makeTheme(mode, depth), sym: UNICODE, t: translator(language), language }}>
     <App />
   </UiContext.Provider>
   ```

   `mode` is `dark` or `light`; `depth` is `truecolor`, `256`, `16`, or `none` when `NO_COLOR` is set; `ASCII` stands
   in for `UNICODE` in a terminal without Unicode; `language` is `en` or `fr`. A component takes the keys only while
   its `focused` property is true, and skips a key that one mounted before it kept (`key.preventDefault()`): the app
   says which one has the focus. The app's own texts go into `en.ts` and `fr.ts`, one a line, and `fr.ts` must have
   the keys of `en.ts`, which the compiler checks. The agent components draw a `Conversation`
   (`src/agent/events.ts`), which `applyEvent` changes as an agent's events arrive; `<AgentSession source={…}>` keeps
   one for the app, on the renderer's clock, and `useAgentSession()` reads it. The base item's `docs` say the same.

4. **Test:** `bun test`, with OpenTUI's test renderer (`testRender` from `@opentui/react/test-utils`, a
   `ManualClock` from `@opentui/core/testing`), as `scripts/native-registry/opentui/wired/test/showcase.test.tsx`
   does for every component.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce; the JSON answer says
`"reinstall": true` when `package.json` gained a package.

### Installing a tview component

[`tview/`](tview/registry.json) holds the base item and 27 components, for a terminal app in Go on tview 0.42 and
tcell 2:

- **the 14 base components**, in `internal/components/`: the nine of [docs/tui-shell.md](../docs/tui-shell.md)
  (`list`, `table`, `text-field`, `checkbox`, `tabs`, `dialog`, `progress-bar`, `spinner` and `toast`) and the
  `button`, `radio-group`, `select`, `setting-row` and `scroll-area` the shell's pages are built with;
- **the 11 components of the Agent page**, in `internal/agent/`: `conversation`, `message`, `composer`,
  `status-line`, `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff` and `code-block`;
- **`agent-model`**, the conversation as plain data with `Apply`, the pure function that applies an event to it, the
  `Source` a real agent implements, the clocks and the `Look` the agent components draw with, which they all need, and
  **`agent-demo`**, a `Source` that plays a sample exchange.

`npx create-bodyshell list --stack tview --components` lists them; each has a page in [`tview/docs/`](tview/docs/),
which `npx create-bodyshell show <name> --stack tview` prints.

In a project made by create-bodyshell, every profile already has the base, the `button`, `radio-group`, `select`,
`setting-row`, `scroll-area`, `dialog` and `toast`, which belong to the template's core: `add` reports them as
present. The other base components belong to its `gallery` module and the agent components to its `agents` module:
`npx create-bodyshell add list table` brings two of the first into a `minimal` or an `agent` project, and
`npx create-bodyshell add conversation composer status-line` the second into a `minimal` one, with the components
they need and their texts, without the Components page or the Agent page.

The items install into any other Go module that requires tview (`github.com/rivo/tview`; the items accept v0.42.x),
on Go 1.26 or newer like the template. From a new one:

1. **Make the module and require the toolkit.** `add` reads tview's version in `go.mod` and stops when the module
   does not require it (`E_TOOLKIT_MISSING`) or requires a version the items do not accept (`E_TOOLKIT_VERSION`):

   ```bash
   mkdir my-app && cd my-app
   go mod init example.com/my-app
   go get github.com/rivo/tview@v0.42.0
   ```

2. **Add the components**, at the root of the module. The base item comes first on its own, then the items each
   component needs:

   ```bash
   npx create-bodyshell add list conversation --stack tview                       # from the registry on GitHub
   npx create-bodyshell add list conversation --registry ../bodyshell/registry/tview  # from a clone
   ```

   The base brings `internal/theme` (the palette in light and dark from `light.json` and `dark.json`, its 256-colour,
   16-colour and `NO_COLOR` fallbacks, the tcell styles drawn with it, the Unicode and ASCII symbols),
   `internal/i18n` (the translation code, with empty `locales/en.json` and `fr.json`) and, in `internal/components`,
   text measured and drawn in terminal cells (`draw.go`), the text, line and rule (`text.go`), the frame and cards
   boxes are drawn with (`frame.go`) and the tests' helpers. It requires tcell, `uniseg` and `golang.org/x/sys` in
   `go.mod`. A component brings its file and its test; an agent component brings its texts in
   `internal/i18n/locales/agents.en.json` and `agents.fr.json`. Every file imports the others by the module's path, as
   `go.mod` names it. The tests of `scroll-area` drive buttons, and those of `setting-row` a choice: they bring
   `button` and `radio-group`.

3. **Require what the new modules need:** `go mod tidy`, which also writes `go.sum`.

4. **Build and test:** `go build ./...` and `go vet ./...`, then `go test ./...`, which draws each component on
   tcell's simulation screen and checks that both languages hold the same keys.

5. **Wire the base into the app.** Make the theme with `theme.New(dark, depth, theme.SymbolsFor(ascii))`: light or
   dark, the terminal's colour depth (the first value of `theme.DetectDepth(os.LookupEnv)`: `NoColor` when
   `NO_COLOR` is set, `TrueColor` when `COLORTERM` is `truecolor` or `24bit` or `WT_SESSION` is set, `ANSI256` when
   `TERM` holds `256`, else `ANSI16`) and ASCII symbols for a terminal without Unicode; `Install` gives tview's own
   styles and borders the theme. Every component takes a pointer to that theme and reads it when it is drawn, so that
   changing the theme in place changes them all. A component is a tview primitive: lay it out with tview's `Flex`,
   `Grid` or `Pages`, or in a `scroll-area`; it keeps its own state and takes its keys and clicks. Its texts come from
   its owner, already translated: `i18n.For(i18n.FR)` gives the French texts. The agent components draw an
   `agent.Conversation` with an `agent.Look` (the theme, the texts and the time); `agent.Apply` changes the
   conversation as an agent's events arrive, and `agent.RealClock` calls back in tview's loop through its `Queue`
   (`func(f func()) { app.QueueUpdateDraw(f) }`). The base item's `docs` say the same.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing a solid component

[`solid/`](solid/registry.json) holds the base item and 55 components, for a web app in TypeScript on SolidJS 1.9,
Kobalte and Tailwind CSS 4, all in `src/components/ui/`:

- **the 24 base components** of [docs/gui-components.md](../docs/gui-components.md), three of them under the
  template's own name, which a project made otherwise names them by: `form-field` for `text-field`, `native-select`
  for `select`, `progress` for `progress-bar`;
- **the other general components**: `avatar`, `input`, `kbd`, `label`, `popover`, `scroll-area`, `skeleton` and
  `sliding-marker`;
- **the 23 components of liquid glass**, drawn in WebGL2 over a picture of what lies under them, with a CSS fallback:
  `glass-stage`, which the others stand on, `glass-swap`, and `glass-button` to `glass-sweep`.

`npx create-bodyshell list --stack solid --components` lists them; each has a page in [`solid/docs/`](solid/docs/),
which `npx create-bodyshell show <name> --stack solid` prints.

In a project made by create-bodyshell, `npx create-bodyshell add dialog` brings a component and those it needs; the
`minimal` profile has the base and the five components of its core (`button`, `badge`, `dropdown-menu`, `kbd` and
`native-select`).

The items install into any other Vite app in TypeScript on SolidJS 1.9.20 (the items accept that version, as the
template pins it), with Tailwind CSS 4. From a new one:

1. **Make the app and ask for the toolkit.** `add` reads the range `package.json` gives `solid-js`, takes the lowest
   version of that range, and stops when the app does not name it (`E_TOOLKIT_MISSING`) or asks for a version the
   items do not accept (`E_TOOLKIT_VERSION`):

   ```bash
   mkdir my-app && cd my-app
   npm init -y
   npm pkg set type=module
   npm install "solid-js@1.9.20"
   npm install --save-dev vite vite-plugin-solid tailwindcss @tailwindcss/vite tw-animate-css typescript
   ```

   Give `vite.config.ts` the Solid and Tailwind plugins (`plugins: [solid(), tailwindcss()]`), and `tsconfig.json`
   what the components are written for: `"jsx": "preserve"`, `"jsxImportSource": "solid-js"`,
   `"moduleResolution": "bundler"` and `"allowImportingTsExtensions": true` (the components import each other as
   `./button.tsx`). The template's [`tsconfig.json`](../templates/solid/tsconfig.json) is a good start: the
   components type-check under its strict options.

2. **Add the components**, at the root of the app. A `package.json` alone does not say that a project takes native
   items (a React, Vue or Svelte project takes its components with shadcn), so name the registry: `--stack solid`, or
   `--registry` with a folder or an address. The base item comes first on its own, then the items each component
   needs:

   ```bash
   npx create-bodyshell add dialog table --stack solid                           # from the registry on GitHub
   npx create-bodyshell add dialog table --registry ../bodyshell/registry/solid  # from a clone
   npm install                                                                   # what the items added
   ```

   The base brings `src/components/ui/theme.css`: the colour tokens in light and dark and their Tailwind names, the
   radii, a text size below `text-xs`, the native select's list in the page, the animations the components move with,
   and reduced motion. A component brings its file in `src/components/ui/`, and adds the packages it imports to the
   `dependencies` of `package.json` (Kobalte, `class-variance-authority`, `cn`, `lucide-solid`), at the template's
   versions, and `add` says so.

3. **Wire the base into the app.** The app's stylesheet imports Tailwind CSS, tw-animate-css, then the base:

   ```css
   @import "tailwindcss";
   @import "tw-animate-css";
   @import "./components/ui/theme.css";
   ```

   The class `dark` on `<html>` switches to the dark theme. A component shows no text of its own: it takes its words
   in its `labels` property, already in the app's language (`<DialogContent labels={{ close: "Close" }}>`,
   `<Spinner labels={{ loading: "Loading" }} />`); the template's `src/i18n/en.ts` and `fr.ts` hold them under `ui`.
   The notifications need one `<Toaster labels={…} />` near the root. The base item's `docs` say the same.

4. **Test:** `npx playwright test`, as `scripts/native-registry/solid/wired/tests/showcase.spec.ts` does for every
   component: each one on a page, the keyboard, the words in English and in French, and an accessibility audit in
   both themes.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce; the JSON answer says
`"reinstall": true` when `package.json` gained a package.

### Installing an ftxui component

[`ftxui/`](ftxui/registry.json) holds the base item and 25 components, for a terminal app in C++20 on FTXUI 7, built
with CMake:

- **the 12 base components**, in `src/components/`: the nine of [docs/tui-shell.md](../docs/tui-shell.md) (`list`,
  `table`, `text-field`, `checkbox`, `tabs`, `dialog`, `progress-bar`, `spinner` and `toast`) and the `button`,
  `radio-group` and `select` of the Appearance page;
- **the 11 components of the Agent page**, in `src/agent/`: `conversation`, `message`, `composer`, `status-line`,
  `approval`, `tool-call`, `plan`, `reasoning`, `streaming`, `diff` and `code-block`;
- **`agent-model`**, the conversation as plain data with `Conversation::apply`, the pure function that applies an
  event to it, the `Source` a real agent implements, and the rows and context the agent components draw with, which
  they all need, and **`agent-demo`**, a `Source` that plays a sample exchange.

`npx create-bodyshell list --stack ftxui --components` lists them; each has a page in [`ftxui/docs/`](ftxui/docs/),
which `npx create-bodyshell show <name> --stack ftxui` prints.

In a project made by create-bodyshell, every profile already has the base and the 12 base components, which belong to
the template's core: `add` reports them as present. The agent components belong to its `agents` module:
`npx create-bodyshell add conversation composer status-line` brings them into a `minimal` project, with the
components they need, their texts and their lines in `cmake/Components.cmake`, without the Agent page.

The items install into any other CMake project that fetches FTXUI (the items accept 7.x from 7.0.3 on), with CMake
3.25 and a C++20 compiler (Visual Studio 2022, GCC 13 or Clang 17, or newer) like the template. From a new one:

1. **Fetch the toolkit in `CMakeLists.txt`.** `add` reads FTXUI's version from the `FetchContent_Declare` that names
   it, in its `GIT_TAG` or in its `URL` (a variable `set()` before it is filled in), or from the least version a
   `find_package(ftxui …)` asks for, and stops when the project takes no FTXUI (`E_TOOLKIT_MISSING`) or one the items
   do not accept (`E_TOOLKIT_VERSION`):

   ```cmake
   cmake_minimum_required(VERSION 3.25)
   project(my_app LANGUAGES CXX)

   include(FetchContent)
   FetchContent_Declare(ftxui
     URL "https://github.com/ArthurSonzogni/FTXUI/archive/refs/tags/v7.0.3.tar.gz")
   FetchContent_MakeAvailable(ftxui)
   ```

2. **Add the components**, at the root of the project, where `CMakeLists.txt` is. The base item comes first on its
   own, then the items each component needs:

   ```bash
   npx create-bodyshell add list conversation --stack ftxui                       # from the registry on GitHub
   npx create-bodyshell add list conversation --registry ../bodyshell/registry/ftxui  # from a clone
   ```

   The base brings `src/theme/` (the palette in light and dark from `light.json` and `dark.json`, its 256-colour,
   16-colour and `NO_COLOR` fallbacks, the styles drawn with it, the Unicode and ASCII symbols), text measured in
   terminal columns (`src/text.hpp`), the boxes and the scrolled area the components draw with
   (`src/elements.hpp`), the keys they share (`src/components/keys.hpp`), the translation code with its catalogues
   (`src/i18n/en.hpp` and `fr.hpp`, which hold only the language's name), and `cmake/Palette.cmake` and
   `cmake/Components.cmake`. A component brings its header and its source, its line in the list of sources of
   `cmake/Components.cmake`, and its texts in the catalogues; the agent components bring their marks in
   `src/theme/symbols.hpp` too (a plan's states, the caret of a text still arriving, the mark of something new
   below).

3. **Build the components into a target**, as the base item's docs say: after the app's target,

   ```cmake
   include(cmake/Components.cmake)
   add_executable(my_app src/main.cpp)
   use_components(my_app)
   ```

   `use_components` gives the target the sources of the base and of every component added, `src` as an include
   folder, the palette's header that `cmake/Palette.cmake` writes from `src/theme/light.json` and `dark.json` when
   CMake configures, C++20, `/utf-8` with MSVC (the texts and the symbols are UTF-8), and FTXUI's `component`, `dom`
   and `screen` libraries. Then `cmake -S . -B build` and `cmake --build build`.

4. **Wire the base into the app.** Make the theme with `app::Theme(dark, depth, ascii)`: light or dark, the
   terminal's colour depth (`app::ColorDepth`: `NoColor` when `NO_COLOR` is set, `TrueColor` when `COLORTERM` is
   `truecolor` or `24bit` or `WT_SESSION` is set, `Ansi256` when `TERM` holds `256`, else `Ansi16`) and ASCII
   symbols for a terminal without Unicode; every component takes that theme, which must outlive it. A base component
   is an FTXUI component (`std::make_shared<app::components::SelectList>(theme, on_pick)`): put it in FTXUI's
   containers, and it takes its keys and clicks while it has the focus. Its texts come from its owner, already
   translated. `app::i18n::tr(lang, "key")` gives a text of the catalogues, where each item adds its own; a key the
   English catalogue lacks stops the build at the line that names it. The agent components turn an
   `app::agent::Conversation` into rows, with a `Ctx` that holds the theme, the language, the width and the time;
   `Conversation::apply` changes the conversation as an agent's events arrive.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce.

### Installing an angular component

[`angular/`](angular/registry.json) holds the base item and 56 components, in `src/components/ui/`:

- **the 24 base components** of [docs/gui-components.md](../docs/gui-components.md), under their names or as
  `form-field` (`text-field`, and the choices of a form), `native-select` (`select`) and `progress` (`progress-bar`);
- **the other components on the Angular CDK** (`avatar`, `kbd`, `label`, `popover`, `scroll-area`, `skeleton`,
  `sliding-marker`…) and `icon`, which draws a Lucide icon;
- **the 23 components of liquid glass**, `glass-*`, drawn in WebGL2 over a picture of what lies under them, with a CSS
  fallback, on their `glass-stage`.

`npx create-bodyshell list --stack angular --components` lists them; each has a page in
[`angular/docs/`](angular/docs/), which `npx create-bodyshell show <name> --stack angular` prints, with an example from
the gallery.

In a project made by create-bodyshell, every profile has the base, and the six components of its core (`button`,
`badge`, `dropdown-menu`, `icon`, `kbd`, `native-select`); the `minimal` profile lacks the others, which belong to its
`controls` and `glass` modules: `npx create-bodyshell add dialog toast` brings them, the components they need, their
rules in `theme.css` and their texts in both catalogues, without the gallery.

The items install into any other Angular 22 app (the items accept `^22.3.0`). From a new one:

1. **Make the app and set up Tailwind CSS 4**, as Angular's guide does it:

   ```bash
   npx @angular/cli@22 new my-app --style css
   cd my-app
   npm install tailwindcss @tailwindcss/postcss postcss
   ```

   with a `.postcssrc.json` that names the plugin (`{ "plugins": { "@tailwindcss/postcss": {} } }`) and
   `@import "tailwindcss";` in `src/styles.css`. The components compile under `ng new`'s strict options.

2. **Add the components**, at the root of the app. A `package.json` alone does not say that a project takes native
   items (a web project takes its components with shadcn), so name the registry: `--stack angular`, or `--registry`
   with a folder or an address. The base item comes first on its own, then the items each component needs:

   ```bash
   npx create-bodyshell add dialog table --stack angular                               # from the registry on GitHub
   npx create-bodyshell add dialog table --registry ../bodyshell/registry/angular      # from a clone
   npm install                                                                         # the packages the items added
   ```

   The base brings `src/components/ui/theme.css`, `src/components/ui/lib/id.ts` and the catalogues `src/i18n/en.ts`
   and `fr.ts`, and adds `tw-animate-css` to the `dependencies` of `package.json`. A component brings its file in
   `src/components/ui/`, its rules in `theme.css` if it has some, its texts in the groups of `en.ts` and `fr.ts`, and
   its packages in `package.json` (`add` says which; install them).

3. **Wire the base into the app.** Import the theme in `src/styles.css`, after Tailwind CSS:

   ```css
   @import "tailwindcss";
   @import "./components/ui/theme.css";
   ```

   Put `class="dark"` on `<html>` for the dark theme. Import a component in the component whose template uses it, and
   give it its words from the catalogue of the reader's language:

   ```ts
   import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "./components/ui/dialog";
   import { en } from "./i18n/en";

   @Component({
     imports: [Dialog, DialogContent, DialogTitle, DialogTrigger],
     template: `<ng-template appDialog #rename="appDialog">
       <app-dialog-content [labels]="texts.ui.dialog"><h2 appDialogTitle>…</h2></app-dialog-content>
     </ng-template>`,
   })
   export class Page {
     protected readonly texts = en;
   }
   ```

   `fr.ts` is typed after `en.ts` (`typeof en`), so the compiler finds a text one language lacks; the app's own texts
   go into both. The base item's `docs` say the same, and each component's page shows it at work.

4. **Build and test:** `ng build`, then `ng test`, as `scripts/native-registry/angular` does for a page of every base
   component, rendered in jsdom in English and in French.

Adding an item again changes nothing. `--dry-run` and `--json` work as for gpui-ce; the JSON answer says
`"reinstall": true` when `package.json` gained a package.

## Updating

The registries follow the templates. After changing a component, its imports, the translations or the theme of
the React, Vue or Svelte template, or a component or its marked blocks in a native template (gpui, gpui-ce, pyside,
slint, zgx, dioxus, winui, egui, flutter, avalonia, ratatui, terminalgui, textual, bubbletea, ink, opentui, tview, ftxui):

```bash
cd packages/create-bodyshell
npm install                                  # once: reading the API needs @babel/parser
npm run build
node dist/cli.js registry --source ../..     # rewrites every registry folder, items and docs/ pages
```

and commit the result with the change. CI fails when the registries no longer match the templates
(`registry --check`), and installs every item into new shadcn, shadcn-vue and shadcn-svelte projects, which must
type-check and build (`scripts/test-registry.sh react|vue|svelte`). For Svelte, the script serves the folder over
HTTP while shadcn-svelte installs the items, since it takes them only by URL.

A native registry is installed by create-bodyshell itself (`scripts/test-native-registry.sh <stack>`), into two
projects: one made by `create-bodyshell` with the profile `minimal`, and one made by `cargo new` (`uv init` for
pyside and textual, `flutter create` for flutter, `go mod init` for bubbletea and tview, a WinUI 3 project written by hand for winui,
`scripts/native-registry/winui`, an Avalonia project written by hand for avalonia, `scripts/native-registry/avalonia`,
a Terminal.Gui project written by hand for terminalgui, `scripts/native-registry/terminalgui`, a Node package written
by hand for ink, `scripts/native-registry/ink`, a Bun package written by hand for opentui,
`scripts/native-registry/opentui`, a CMake project written by hand for ftxui, `scripts/native-registry/ftxui`) and set
up as the base item says. Every item is added one by one (the base item first in the second
project). Both projects must build without a warning and pass their tests (for pyside, a test the script writes
loads every QML file of the items), and adding every item again must change nothing. When an item breaks, the
script names it. zgx's items are Luau, which no build checks: there zgx's lint must find no error in the scripts,
and a page of every component (`scripts/native-registry/zgx`) must build headless in English and in French with all
its words found. winui's second project shows a page of every component once in its window, which ends the app with
an error when a component does not load or the texts are not found. flutter's projects must pass `flutter analyze` with
no issue, and their tests, those the items bring among them. avalonia's second project gets a window of every
component and tests that drive it on Avalonia's headless platform: it loads in English and in French with its texts
found, its table sorts, the dialogs open over it and a toast shows in it. terminalgui's second project gets a screen of
every component and tests that drive it on a simulated terminal: it draws in English and in French with its texts
found, in Unicode and in ASCII, its components take their keys, its dialog opens over it and the demo agent plays into
the agent components. textual's projects both get a test (`scripts/native-registry/textual`) that sets the base up as
its docs say and drives every component, light and dark, in truecolor and in 16 colours, with Unicode and ASCII
symbols, in English and in French, with no key shown in place of its text. bubbletea's and tview's are Go, whose compiler has no
warning: gofmt must find nothing to reformat and `go vet` nothing to report in both projects, and their tests pass,
those the items bring among them; the second runs `go mod tidy` first, as the base item says. ink's projects both get
a screen of every component and tests that drive it on Ink's test terminal (`scripts/native-registry/ink`): it draws
light and dark at every colour depth, with Unicode and ASCII symbols, its base components take their keys only with
the focus, and the demo agent plays an exchange into the agent components, in English and in French with no key
shown in place of its text; the second project's `package.json` gets React from the base item. opentui's projects
get the same screen and tests, drawn by OpenTUI's test renderer on a clock the tests move
(`scripts/native-registry/opentui`), with Bun installing, type-checking and testing; the second project's
`package.json` gets React and OpenTUI's React renderer from the base item. ftxui's projects build with warnings as
errors in their own code and pass their tests under CTest; the second gets a test that draws every component on
FTXUI's screen in memory, with Unicode and ASCII symbols, in English and in French, the demo agent playing into a
conversation (`scripts/native-registry/ftxui`). angular's second project is an app written as `ng new` makes it,
with Tailwind CSS 4 (`scripts/native-registry/angular`): with the base item alone it builds and passes its test, and
with every item it gets a page of every base component and tests that render it in jsdom, in English and in French
with the texts the items brought, its dialog opening and closing and a notification showing; in both projects a
warning of Angular's builder fails the run. Run it before pushing a change to a native component:

```bash
scripts/test-native-registry.sh gpui-ce /tmp/native   # builds the tool in /tmp/native/tool, then both projects
```

## Licence

Each component keeps the licence of the template it comes from; a component written after another library says
so in its first comment (for example "After the Code Block of affectUI and of beUI (MIT)"). See each template's
`LICENSE` and third-party notices.
