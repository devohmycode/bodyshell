# Bodyshell React

A React app with the Decurion look: colour tokens in OKLCH, a light and a dark theme to pick from (the built-in
one and 31 bundled ones), the Atkinson Hyperlegible font, a blurred veil with grain, a resizable sidebar and a
settings page, in English and French. Started from the `react` template of
[Bodyshell](https://github.com/devohmycode/bodyshell).

The code comes from Decurion (MIT), without its server, agents or terminal: only the interface is left.

## Getting started

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # type-checks, then builds into dist/
npm run lint       # Oxlint; a warning fails
npm run format     # formats the code with Oxfmt; format:check only checks
```

A new project may need one `npm run format` first: leaving modules out can leave a few lines the formatter would join.

Node 22.12 or newer.
<!-- @bodyshell:if gallery -->

`npm run test:components` opens the Components page in Chromium and tests its 24 base components
(`tests/components`): the keyboard and the focus, their roles and names, Escape on what floats over the page, the
disabled states, and an accessibility audit (axe) in the light and the dark theme. The first run downloads
Playwright's Chromium, about 100 MB; on Linux, `npx playwright install --with-deps --only-shell chromium` adds the
libraries it needs. `npx create-bodyshell verify` runs these tests too.
<!-- @bodyshell:end -->

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To
start another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack react --profile agent
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core`, `desktop` |
| `agent` | `core`, `desktop`, `controls`, `agents`, `usage` |
| `files` | `core`, `desktop`, `files` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | sidebar, home and settings pages, theme tokens and themes, veil, appearance and language settings, and the components they use (always there) |
| `desktop` | the Electron desktop shell, with the Mica and Acrylic materials of Windows 11 |
| `controls` | 50 general components: dialogs, sheets, fields, choices, menus, tabs, tables, lists, notices… |
| `agents` | 31 AI and agent components (needs `controls`) |
| `usage` | provider icons, usage bars and cards, quota banner |
| `files` | the Files page: a file browser that reads the disk in the desktop shell, or a picked folder in a browser |
| `glass` | 23 liquid glass components drawn in WebGL2: a stage, and buttons, controls, fields, menus, a dialog, accordions, toasts and a sweep on it |
| `styles` | the component style editor (with its export and import) and the surface finish of the Appearance page; the `full` profile only |
| `gallery` | the Components page that shows every kept component (needs `controls`) |

A module left out can be added later, from the project folder. The command regenerates the template with and
without the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add agents
```

## What is inside

| Part | Where |
| --- | --- |
| Theme tokens, fonts, material rules | `src/index.css` |
| Shell: sidebar, top row, content area | `src/Layout.tsx`, `src/Sidebar.tsx` |
| Pages | `src/pages/` |
| Routes | `src/router.ts` |
| Preferences and saving | `src/preferences.ts` |
| Themes: roles, palettes, applying them to the page | `src/theme/` |
| Veil over the page | `src/visualEffects.ts`, `src/visualEffects.css`, `src/VisualEffects.tsx` |
| Frost on the prompt input | `src/promptFrost.css` (`data-prompt-frost` on `<html>`), the `promptFrost` preference |
| Settings | `src/settings/` |
| Components | `src/components/ui/` |
| Translations (English, French) | `src/i18n/` |

<!-- @bodyshell:if gallery -->
The Components page and its gallery are in `src/pages/ComponentsPage.tsx` and `src/pages/gallery/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
The Electron desktop shell is in `electron/` and `scripts/electron-dev.mjs`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if files -->
The file browser is in `src/pages/FilesPage.tsx` and `src/files/` (see [File browser](#file-browser)).
<!-- @bodyshell:end -->

### Stack

React 19, TypeScript 7, Vite 8, Tailwind CSS 4 with `tw-animate-css`, Base UI for the controls that need
keyboard and focus handling, TanStack Router, Lucide icons, `cn` to join classes and
`class-variance-authority` for variants. The versions are Decurion's, pinned in `package.json`.

## Theme

`docs/tokens.md` lists every colour with its light and dark values, its line, the texts that must stay readable on it
and the edges that must be seen there; `tokens.json` holds the same for tools, and `npx create-bodyshell verify`
checks both after a change.

The colours are CSS variables in `src/index.css`, under `:root` for light and under `.dark` for dark. Tailwind
exposes them as classes: `bg-background`, `text-muted-foreground`, `border-border`, `bg-primary/85`.

| Variable | Role |
| --- | --- |
| `--background`, `--foreground` | page background, text |
| `--card`, `--popover` | cards, menus and dialogs |
| `--primary`, `--primary-foreground` | accent and the text on it |
| `--secondary`, `--muted`, `--accent` | quiet backgrounds, hover |
| `--muted-foreground` | secondary text |
| `--destructive`, `--warning`, `--success` | states |
| `--border`, `--ring` | borders, focus ring |
| `--input` | edge of fields, check boxes and round options, track of a switch that is off |
| `--sidebar`, `--sidebar-accent`, `--sidebar-border` | sidebar |
| `--chart-1` to `--chart-7` | chart series |
| `--radius` | base radius, 0.625 rem |

A theme replaces these variables on `<html>`. The built-in theme is the one in `src/index.css`; the 31 others
are in `src/theme/bundledThemes.ts` (Ayu, Catppuccin, Solarized, GitHub, One, Gruvbox, Rosé Pine, Tokyo Night,
Everforest, Dracula, Nord, Monokai, Kanagawa, Night Owl).

To change the built-in theme, edit together `src/index.css` and `BUILTIN_PALETTES` in `src/theme/palette.ts`
(the same colours in hexadecimal, for the previews).
<!-- @bodyshell:if desktop -->
In the desktop shell, also edit `COLORS` in `electron/main.ts` (the window's background before the first paint).
<!-- @bodyshell:end -->

To add a theme, add an entry to `SPECS` in `src/theme/bundledThemes.ts`, or build a whole palette from two
colours with `derivePalette(appearance, background, accent)` from `src/theme/palette.ts`, which keeps text
readable and the edge of a field visible on every surface.

## Settings

The preferences are saved in `localStorage` under the `bodyshell-react.preferences` key, and the colours of the
chosen theme under `bodyshell-react.theme` so that `index.html` applies them before the first paint. The defaults
are in `src/preferences.ts` and `src/visualEffects.ts`.

| Setting | Default |
| --- | --- |
| Language | the system's (also: English, French) |
| Mode | the system's (also: light, dark) |
| Light theme, dark theme | the built-in theme |
| Font | Atkinson Hyperlegible (also: the system's) |
| Window background | plain (also: Mica, Acrylic) |
| Window tint | the theme's background at 65% |
| Veil | off |
| Veil: blur, strength, grain, grain size | 64 px, 15%, 5%, 0.5 |
| Veil: contrast, brightness, blend | 100%, 100%, normal |
| Frost on the prompt input | off |
| Sidebar | shown, 256 px (from 200 to 480 px) |
| Motion | the system's (also: reduced, off) |
| Visual effects | on |
| Surface finish (`styles` module) | original (also: opaque, tinted, glass) |
| Component styles (`styles` module) | none: each component keeps its theme's look |

The window background and its tint show only in the Electron shell on Windows 11 22H2 or newer. A change of
mode or theme fades in, unless the system asks to reduce motion.

Motion: System is full motion unless the system asks to reduce it; Reduced keeps short fades; Off removes the
interface's transitions. `src/motion.ts` puts the resolved value (`full`, `reduced` or `off`) in `data-motion` on
`<html>`, which the styles and the components read.

The **Visual effects** switch turns the surface finish and the veil off together and keeps their settings. With a
finish other than Original, cards, the sidebar and pop-ups take it, with its shadow (`src/surfaceEffects.ts`,
`data-surface-effect` on `<html>`). Surfaces stay opaque, and the veil is hidden, when the system asks for more
contrast, forced colours or reduced transparency, or when the browser has no `backdrop-filter`; the settings say why.
A Tinted or Glass opacity too low for text to read at 4.5:1 is raised, and the settings say to what; when no opacity
of its range is enough, the surface is opaque.

The **Component styles** editor changes a property (corner radius, padding, border, shadow, focus ring…) of all
components or of the button, text field, menu or card, with a preview in each state (normal, hover, focus, disabled,
error); nothing changes until Apply styles. Export styles downloads them as `component-styles.json`, with
the light and dark themes chosen; Import styles… loads such a file, from this app or another one, into the preview. A
file over 64 KB, not JSON, or holding code or a link is refused whole; values that are unknown or out of range are
listed and left out. The styles are saved under `componentStyles` (`src/settings/ComponentStyleEditor.tsx`).

## Components

Every component in `src/components/ui/` can be copied into another project with its imports.

- Always there: button, badge, key, native select, menu, popover, colour picker.
<!-- @bodyshell:if controls -->
- General (`controls`): input, text area, label, form fields, alert, separator, spinner, dialog, confirm
  dialog, sliding marker, avatar, card, checkbox, switch, tooltip, tabs, collapsible, progress (bar and ring),
  scroll area, skeleton, empty state, list.
<!-- @bodyshell:end -->
<!-- @bodyshell:if agents -->
- AI and agents (`agents`): prompt input, attachments, model selector, message queue, message, message
  branches, message scroller, message actions, response stream, suggestions, thinking loader, reasoning, agent
  activity, run activity, todo list, checkpoint, tool call, tool approval, edit approval, questionnaire, code block, file diff, terminal,
  file tree, stack trace, test results, citations, context meter.
<!-- @bodyshell:end -->
<!-- @bodyshell:if usage -->
- Providers and quotas (`usage`): provider icon, usage meter (bar, card and group), quota banner.
<!-- @bodyshell:end -->

The first seventeen come from Decurion's registry, itself taken from shadcn/ui in the "base-nova" style. The
forty others are written for this template, on Base UI and the theme tokens, with no added dependency (their
animations are CSS): twenty-six after the affectUI and beUI catalogues, fourteen after those of assistant-ui, AI
Elements and AI Elements Vue. The details are in `THIRD_PARTY_NOTICES.md`.

With `controls`, the 24 base components that every windowed template offers (`docs/gui-components.md` in the
Bodyshell repository) are all here. Four of them keep the name they had and answer to the common one too: `form-field` (the field with its label, hint and error) to `text-field`,
`native-select` to `select`, `progress` to `progress-bar` and `data-table` to `table`, so `npx create-bodyshell add
table` adds `data-table`.

A component never holds its own texts ("Copy", "Thought for 4 s", a tool's state): it takes them in a `labels`
property, and the app passes the messages of the language in use, `useI18n().t.ui` (see Translations).

`npx create-bodyshell new component <name> --title <English> --title-fr <French> --description <what it is for>`
writes a new one in this shape: its file, its texts in both languages and, when the project has the gallery, its
section there.

`src/components/ui/lib/commands.ts` holds the command catalogue and the shortcut router. `createCommandCatalog`
takes commands with an ID, a scope, a group, a label, keys and an availability, gives the items of a palette, a
context menu or a dropdown menu, and runs a command by its ID or its shortcut; `Mod` is ⌘ on Apple systems and Ctrl
elsewhere, and two commands of one scope cannot share a shortcut. `createShortcutRouter` gives each key press to one
binding at most: the open dialog, then the focused component, the page, then the app. Keys that type or edit text
stay in fields, and the keys the browser or the system keeps are left to them. The app's router is
`src/shortcuts.ts`: the layout registers Ctrl+B (⌘B on a Mac), which shows or hides the sidebar when no text field
has the focus, and a page adds its bindings while it is shown.
<!-- @bodyshell:if controls -->

- `data-table.tsx`: given a `max-h-*` class, the rows scroll under a header that stays in sight. A column marked
  `sortable` sorts the rows from its header, up then down (`aria-sort` says which); `compare` sorts it another
  way, `sort` and `onSortChange` let the app hold the sort. `selectable` turns the table into a WAI-ARIA grid
  with one tab stop: a click, the arrows, Home and End select a row (`selectedKey`, `onSelectedKeyChange`),
  Enter or a double click opens it (`onOpen`), and the up arrow from the first row reaches the sortable headers,
  where the left and right arrows move and Enter sorts.
- `textarea.tsx`: grows with its text up to `max-h-48`, about nine lines, then scrolls; another `max-h-*` changes
  that height. Growing needs `field-sizing`, which Chromium has (so Electron); elsewhere the field keeps its
  height and scrolls.

With the gallery, `npm run test:components` checks in Chromium that the header stays while the rows scroll, that
a header sorts up then down, that a click and the arrows select a row, and that the text area stops growing at its
height and scrolls. The rest was checked by hand, with the keyboard and the mouse, in both themes: a row moved to
with the arrows is not hidden under the header, sorting by number, and one tab stop leads into the table and back
to the row last selected.
<!-- @bodyshell:end -->

<!-- @bodyshell:if agents -->
### AI and agent components

None of them calls a model: each one shows the state it is given, and the app updates it as its own stream goes.

- `prompt-input.tsx`: Enter sends, Shift+Enter adds a line; `loading` turns the send button into a stop button
  (`onStop`). `models` and `actions` fill the two menus, `toolbar` takes other controls.
- `message-scroller.tsx`: stays on the latest message while the reader is there, lets go as soon as they scroll
  up, and offers a button to come back.
- `response-stream.tsx`: takes the text that has arrived so far in `text` and `status` (`streaming`,
  `complete`, `error`); a screen reader hears it once, at the end.
- `thinking-loader.tsx`: moves from one phase to the next every `interval` milliseconds, or follows `phase`;
  `done` stops it on the elapsed time.
- `edit-approval.tsx` shows the scope and proposed edits before asking for a one-time decision.
  Supply a fresh call ID for each retry. The caller checks the decision against the active request before
  running a tool, then passes that request and the actual file changes back in `result`. The gallery simulates
  a partial edit in memory. Denied, cancelled and expired requests never start a tool.
- `run-activity.tsx` groups tool calls by task. Key each log by conversation, branch and run.
  Supply stable call IDs and an `onReturn` callback that focuses the original message.
- `agent-activity.tsx`, `todo-list.tsx`, `tool-call.tsx`, `file-diff.tsx`: collapsible blocks; the first two
  fold by themselves once the work is done (`collapseOnComplete`).
- `tool-approval.tsx`: `status` is `pending`, `approved` or `denied`; once answered, the card shrinks to one line
  that stays in the conversation.
- `code-block.tsx`: highlights code with `lib/highlight.ts`, a small tokenizer without grammars (ts, tsx, js,
  json, css, bash, python, yaml, toml). For other languages, plug a highlighter in its place.
- `citations.tsx`: `Citations` wraps the text and its sources; pressing a marker opens the list and points to
  the source.
- `context-meter.tsx`: the ring warns at 80% of the limit and alerts at 95% (`warnAt`, `dangerAt`).
- `attachments.tsx`: three layouts (`grid`, `inline`, `list`); an item carries `progress` while it uploads or
  `error` if it fails, and `onRemove` adds the button that removes it.
- `model-selector.tsx`: a searchable list, grouped by provider with its icon; `efforts` adds the reasoning
  effort menu.
- `reasoning.tsx`: opens while the model thinks (`streaming`), measures the time and folds at the end, unless
  the reader touched the fold (`autoClose`).
- `message-branches.tsx`, `message-queue.tsx`, `checkpoint.tsx`: move from one version of an answer to
  another, see and take back queued messages, go back to an earlier state of the conversation.
- `questionnaire.tsx`: an agent's question, single or multiple choice (`multiple`), with a free answer
  (`allowOther`); once answered (`answer`), the card shrinks to its answer.
- `terminal.tsx`: shows a command's output with its ANSI colours (`lib/ansi.ts`), follows new lines while the
  reader is at the bottom, and shows the exit code.
- `file-tree.tsx`, `stack-trace.tsx`, `test-results.tsx`: the tree of touched files with their added and
  removed lines, an `error.stack` trace split into calls (library ones dimmed), and the test suites, where the
  failing ones open by themselves.

The animations of these components are declared in `src/index.css` (`--animate-shimmer`, `--animate-rise`,
`--animate-typing`, `--animate-indeterminate`): copy them along with the components.

Not taken from affectUI and beUI: affectUI Pro elements (paid, their code is not public), illustrations and
motion effects, image generation, the voice note and orb, the chat app shell and the "/" commands of the prompt.

Not taken from assistant-ui and AI Elements: what needs another library or a service (Markdown rendering,
Mermaid diagrams, formulas, maps, charts, web preview, code sandbox), voice (dictation, reading,
transcription), flow canvases, the conversation list, image generation and the cost meter.
<!-- @bodyshell:end -->

<!-- @bodyshell:if usage -->
### Provider and quota components

- `provider-icon.tsx`: a provider's mark among the sixteen of `lib/providers.ts` (OpenAI, Codex, Anthropic,
  Claude, Claude Code, Gemini, Antigravity, Grok, xAI, Cursor, Mistral, DeepSeek, Meta, GitHub Copilot, Ollama,
  OpenRouter), in the text colour or, with `colored`, in the provider's own. An unknown provider shows its
  initial. To add one, copy its mark's path from Lobe Icons.
- `usage-meter.tsx`: `UsageBar` is the bar alone, filled up to `value` and hatched beyond, with a pace line
  (`marker`, the share of the period already passed) and the time before it resets (`reset`); `UsageCard` adds
  the label, the percentage and the trend (`trend`); `UsageGroup` gathers a provider's cards under its name,
  icon and colour, which the bars take up.
- `quota-banner.tsx`: what is left of a quota (`used`, `limit`) and the time before it comes back
  (`resetsIn`). The banner turns orange from `warnAt` (90% by default) and red once the quota is spent;
  `action` adds a button, which takes the accent colour from the warning on.

Provider marks belong to their owners: they name a service, they do not dress the app. No component reads an
account: the figures come from the app.
<!-- @bodyshell:end -->

<!-- @bodyshell:if glass -->
### Liquid glass components

`glass-stage.tsx` is a stage: its children are what the glass lies over, and the glass components inside it
draw on one canvas over a picture of them, in WebGL2 (one context for the whole page). The glass bends,
magnifies, splits and frosts that picture, and lights where it is pressed. On the stage: `glass-button.tsx`
(two buttons pulled together melt into one), `glass-action-button.tsx`, `glass-button-group.tsx`,
`glass-slide-to-confirm.tsx`, `glass-tabs.tsx`, `glass-switch.tsx`, `glass-checkbox.tsx`, `glass-slider.tsx`,
`glass-card.tsx`, `glass-badge.tsx`, `glass-input.tsx` (its clear button pinches off as a droplet),
`glass-dialog.tsx`, `glass-select.tsx` (its list swells out of the button, held by a neck),
`glass-dropdown-menu.tsx`, `glass-popover.tsx`, `glass-menu.tsx` (with a submenu), `glass-search.tsx` (its layers
bud off as droplets), `glass-accordion.tsx` (pills that grow into cards), `glass-accordion-tiles.tsx`,
`glass-toast.tsx` (the stage leans in and ripples as a toast arrives) and `glass-sweep.tsx` (a wave of colour
turns the stage to its new page); `glass-swap.tsx` changes a label letter by letter. The dialog, the toasts and
the pill accordion cover or stand in the corner of their stage: put them straight in their `GlassStage`. The
popups and the dialog open inside their stage, which clips them. The engine is plain TypeScript in `lib/glass/`.

A stage's lens takes a `preset` (clear, frosted or thick) and a `lens` that sets any of its six settings (bend
at the rim, magnify, colour split, frost, tint, bevel width); `pull={false}` keeps held glass in place.
`GlassConfig`, from `glass-stage.tsx`, gives every stage and label inside it these defaults and the tempo of
label changes. The gallery's Glass tab opens on a panel of these settings, as the kit's demo does.

The picture is the stage's markup and the app's stylesheets painted as an SVG image, with the page's fonts;
images and anything loaded from another address do not show in it. It is taken again when the stage changes
size, when what lies under the glass changes and when the theme changes. The glass is tinted white in a light
theme and black in a dark one, and the accents come from the theme's tokens. Without WebGL2 the stage sets
`data-glass="css"` and the components fall back on CSS blur. The motion values are those of the liquid-glass
kit and Glass HQ's liquid-glass, and the sweep's wave follows Distortion Waves (see `THIRD_PARTY_NOTICES.md`).
<!-- @bodyshell:end -->

<!-- @bodyshell:if gallery -->
### Gallery

The Components page shows each component in use, in families kept in the address
(`#/components?family=agents`). The AI family's conversation is played by a script. The page is a reference:
remove the `gallery` module (or the page, its route and `src/pages/gallery/`) once the app is under way.
<!-- @bodyshell:end -->

<!-- @bodyshell:if files -->
## File browser

The **Files** page is a small file browser to build on: a file manager, a picker for documents, a media library…

- **Places and drives** on the left: home, desktop, documents, downloads, pictures, music, videos, then the drives
  and mounted volumes with their free space.
- **Path bar**: each folder of the path is a button; the pencil, or Ctrl+L, turns it into a text field where a path
  can be typed (Enter opens it, Escape cancels).
- **List or tiles**: the list sorts by name, date, kind or size (a second click reverses), folders first and numbers
  in natural order (`file2` before `file10`). When the pane is narrow, the Kind and then the Modified columns give
  way to the name.
- **Filter** (Ctrl+F) on the name, **hidden items** on demand (they show faded), **preview pane** with the facts of
  the chosen item, the picture of an image and the first lines of a text file.
- **Opening**: double click or Enter opens a folder in place and a file with the app the system picks for it.
- **Keyboard**: arrows move the selection, Home and End go to the first and last item, Backspace or Alt+Left back,
  Alt+Right forward, Alt+Up parent folder, F5 refresh.

Where the files come from:

<!-- @bodyshell:if desktop -->
- In the desktop shell, the main process reads the disk (`electron/files.ts`), through `window.bodyshellFiles`,
  which `electron/preload.ts` exposes (`src/files/electronSource.ts` calls it). Each request checks that it comes
  from a page of the app and that its path is absolute. "Copy path" and "Show in the file manager" are there too.
  Node cannot read the hidden attribute of Windows: there, names Windows hides (`AppData`, `desktop.ini`,
  `$Recycle.Bin`…) count as hidden, besides those that start with a dot.
<!-- @bodyshell:end -->
- In a browser, the File System Access API reads a folder the user picks, and everything under it
  (`src/files/browserSource.ts`). Chrome and Edge have it; Firefox and Safari do not, and the page says so.
- `src/files/source.ts` picks one; `src/files/useFileBrowser.ts` holds the state (history, sorting, filter,
  selection, preview) in a `FileBrowser` store that `useFileBrowser` gives to the page, and works with either.

To add a kind of file, add its extension to `EXTENSIONS` in `src/files/kinds.ts`, and its icon to `ICONS`. The
browser reads and opens; copying, moving, renaming and deleting, a recycle bin and thumbnails are the natural next
steps (new channels in `src/files/bridge.ts` and `electron/files.ts`, new methods on `FileSource`).
<!-- @bodyshell:end -->

## Translations

The app speaks English and French, with typed dictionaries and no library. Settings › General › Language picks
one, or "System" to follow the device; the choice is saved with the other preferences.

- `src/i18n/en.ts` holds every message and is the reference: `src/i18n/fr.ts` is typed after it, so `tsc`
  reports a missing or extra message.
- A message is a string, or a function when it holds a value: in a component,
  `const { t } = useI18n()`, then `t.home.intro` or `t.themes.seeDark(count)`.
- `t.ui` holds what the components say; pass its sections to their `labels` property
  (`<Spinner labels={t.ui.spinner} />`).
- Outside React, `messages()` gives the messages of the language in use.
- To add a language, copy `fr.ts` to, say, `de.ts`, translate it, and add it to `languages` in
  `src/i18n/languages.ts` and to `catalogs` in `src/i18n/index.ts`.
<!-- @bodyshell:if gallery -->
- The gallery's sample content (conversations, forms, code) is in English only; its titles follow the language.
<!-- @bodyshell:end -->

## Adding a page

`npx create-bodyshell new page <name> --title <English> --title-fr <French> --icon <Lucide icon>` takes these steps
and writes above the lines that mark where a page goes (`New pages above (create-bodyshell new page).` and the
like): keep them. By hand:

1. Create the component in `src/pages/`.
2. Declare its route in `src/router.ts`.
3. Give it a name in every language: `pages.<id>` in `src/i18n/en.ts` and `src/i18n/fr.ts`.
4. Add its link to `PAGES` in `src/Sidebar.tsx`.

## Renaming the app

`create-bodyshell` already gave the app its name. To change it later, the name appears in `index.html`,
`APP_NAME` in `src/Sidebar.tsx`, `package.json` (`name`, `build.appId`, `build.productName`), and the
`bodyshell-react.preferences` and `bodyshell-react.theme` keys (`src/preferences.ts`, `src/theme/theme.ts` and the
script in `index.html`).
<!-- @bodyshell:if desktop -->
The desktop shell names its window in `electron/main.ts`.
<!-- @bodyshell:end -->

<!-- @bodyshell:if desktop -->
## Electron desktop shell

The window has no title bar on Windows and Linux: the page's top row moves it and the system buttons sit on it.
The page talks to the window through `window.bodyshellDesktop`, two functions exposed by `electron/preload.ts`:
the window says whether it can draw a material, the page gives it its colours and the chosen material.
<!-- @bodyshell:if files -->
The file browser has its own bridge, `window.bodyshellFiles` (see [File browser](#file-browser)).
<!-- @bodyshell:end -->

```bash
npm run electron:dev       # Vite's server, then Electron on it
npm run electron:start     # builds everything, then starts Electron on dist/
npm run electron:package   # installer in release/ (electron-builder)
```

Once built, the page is served by the app's own protocol (`app://bodyshell/`), limited to the `dist/` folder.
The installer's icon is `build/icon.png`.

Without the `desktop` module, `src/desktop.ts` does nothing.
<!-- @bodyshell:end -->

## Differences from Decurion

- Themes are fixed in the code; Decurion keeps them on its server, with import, export and an editor.
- The terminal colours are not taken.
- The veil draws a default colour (`BUILTIN_WASH`) as soon as it is on; in Decurion, without a chosen colour or
  image, only the grain shows.
- Translations are typed dictionaries in `src/i18n/`, without Lingui.
- Page addresses are in the fragment (`#/settings`), so that the built page opens from any folder.

## Third-party licences

The template is under the MIT licence (`LICENSE`). The details and the notices to keep are in
`THIRD_PARTY_NOTICES.md`.

| Part | Licence |
| --- | --- |
| Decurion (origin of this template) | MIT |
| Components taken from shadcn/ui | MIT |
| Components written after affectUI (free elements) and beUI | MIT |
| Components written after assistant-ui and the shadcn/ui registry | MIT |
| Components written after AI Elements (Vercel) and AI Elements Vue | Apache-2.0 |
| Provider marks, Lobe Icons paths | MIT, trademarks of their owners |
| Colour maths adapted from T3 Code | MIT |
| Editor theme palettes | MIT |
| React, Vite, Oxlint, Oxfmt, Tailwind CSS, Base UI, TanStack Router, `cn`, `tw-animate-css`, Electron | MIT |
| `class-variance-authority`, TypeScript | Apache-2.0 |
| Lucide | ISC |
| Atkinson Hyperlegible Next and Mono | SIL OFL 1.1 |
