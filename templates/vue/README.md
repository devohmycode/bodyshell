# Bodyshell UI

A Vue 3 app with the Bodyshell look: dark or light theme, a frosted overlay with grain and blend modes, filters,
font choice and a full settings page. Started from the `vue` template of
[Bodyshell](https://github.com/devohmycode/bodyshell).

<!-- @bodyshell:if gallery -->
This is not a copy of Sigma File Manager. The look uses the same CSS technique with an original implementation;
no file of this project comes from it.
<!-- @bodyshell:end -->

## Getting started

```bash
npm install
npm run dev        # http://127.0.0.1:1420
npm run build      # type-checks, then builds into dist/
npm run lint       # Oxlint; a warning fails
npm run format     # formats the code with Oxfmt; format:check only checks
npm run check:messages   # every text key the code reads exists, and every key is read
```

`npx create-bodyshell verify` runs the build, the lint and the text check, as CI does. A new project may need one
`npm run format` first: leaving modules out can leave a few lines the formatter would join.
<!-- @bodyshell:if gallery -->

`npm run test:components` opens the Components page in Chromium and tests its 24 base components
(`tests/components`): the keyboard and the focus, their roles and names, Escape on what floats over the page, the
disabled states, and an accessibility audit (axe) in the light and the dark theme. The first run downloads
Playwright's Chromium, about 100 MB; on Linux, `npx playwright install --with-deps --only-shell chromium` adds the
libraries it needs. `npx create-bodyshell verify` runs these tests too.
<!-- @bodyshell:end -->

Node 22.12 or newer.

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To
start another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack vue --profile agent
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core`, `desktop` |
| `agent` | `core`, `desktop`, `controls`, `agents`, `usage` |
| `files` | `core`, `desktop`, `files` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | title bar, navigation rail, home and settings pages, theme tokens, frosted overlay, appearance settings (always there) |
| `desktop` | the Tauri 2 desktop shell in `src-tauri/` |
| `controls` | 49 general components: buttons, fields, menus, dialogs, tabs, tables, a colour picker… |
| `agents` | 27 AI and agent components (needs `controls`) |
| `usage` | provider icons, usage bars and cards, quota banner (needs `controls`) |
| `files` | a Files page: places and drives, path bar, list or tiles, sorting, filter, preview, opening with the system's app |
| `glass` | 26 liquid glass components drawn in WebGL2: a stage and its settings, and on it buttons, controls, fields, menus, a dialog, accordions, toasts and a sweep |
| `gallery` | the Components page that shows every kept component (`--demo`) |

A module left out can be added later, from the project folder. The command regenerates the template with and
without the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add agents
```

## What is inside

| Part | Where |
| --- | --- |
| Shell: title bar, navigation rail, content area | `src/layouts/` |
| Pages: Home, Settings | `src/components/HomeView.vue`, `src/pages/` |
| Routes | `src/router.ts` |
| Theme tokens (HSL colours, radii, sizes) | `src/styles/theme.css` |
| Appearance settings: types, defaults, lists | `src/appearance/` |
| Settings state and saving | `src/stores/appearance.ts` |
| Frosted overlay, grain, blending | `src/components/VisualOverlay.vue` |
| Frost on the prompt input | `src/styles/frost.css` (`data-prompt-frost` on `<html>`), the `promptFrost` setting |
| Components | `src/components/ui/` |
| Translations (English, French) | `src/i18n/` |

<!-- @bodyshell:if gallery -->
The Components page and its gallery are in `src/pages/ComponentsPage.vue` and `src/pages/gallery/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
The Tauri 2 desktop shell is in `src-tauri/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if files -->
The file browser is in `src/pages/FilesPage.vue` and `src/files/` (see [File browser](#file-browser)).
<!-- @bodyshell:end -->

### Stack

Vue 3.5, TypeScript, Vite, Pinia, Vue Router, vue-i18n, Lucide icons, and Reka UI for the components that need keyboard
and focus handling (dialogs, menus, tabs, lists, compound fields). Styling is plain CSS with variables; there is
no Tailwind and no preprocessor.

## Theme

`docs/tokens.md` lists every colour with its light and dark values, its line and the texts that must stay readable
on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a change.
Every pair reaches 4.5:1 in both themes, since `--accent`, `--danger`, `--success` and `--warning` also colour text:
keep it so when you change a colour.

Colours are HSL triplets in `src/styles/theme.css`, under `:root` for the light theme and `:root.dark` for the
dark one. Use them as `hsl(var(--name))`, or `hsl(var(--name) / 50%)` for transparency.

| Variable | Role |
| --- | --- |
| `--bg`, `--bg-deep` | window background, title bar and rail background |
| `--panel`, `--nested` | cards, the folded part of a card |
| `--fg`, `--muted`, `--icon` | text, secondary text, icons |
| `--line` | borders and separators |
| `--accent`, `--accent-fg` | accent and the text on it |
| `--input` | background of fields and buttons |
| `--danger`, `--success`, `--warning` | states |
| `--radius-sm`, `--radius`, `--radius-lg` | radii of 6, 8 and 12 px |
| `--rail-width`, `--bar-height` | rail width, title bar height |

To change the accent, change `--accent` in both blocks.

## Appearance settings

Settings are saved in `localStorage` under the key `bodyshell-ui.appearance`. Their defaults are in
`src/appearance/defaults.ts`.

| Setting | Default |
| --- | --- |
| Theme | dark (also: light, system) |
| Interface font | system font |
| Overlay: blur, opacity, grain, grain scale | 64 px, 15%, 5%, 0.5 |
| Home overlay: blur, opacity | 32 px, 8% |
| Frost on the prompt input | off |
| Blend mode | normal, 15 modes to pick from |
| Filters: brightness, contrast, dialog blur | 100%, 100%, 8 px |
| Same settings on every page | yes |

The "List fonts" button reads the installed fonts with the Local Font Access API of Chromium browsers, once the
user agrees. Where the API is missing, the button does not show and the short list stays.

## Components

Each component is one file in `src/components/ui/`, driven by props, with no dependency beyond Vue, Reka UI and
Lucide; only `AppBreadcrumb` also needs Vue Router. The general families follow the catalogue of
[SIGMA-UI](https://github.com/sigma-hub/sigma-ui); the AI families follow those of affectUI, beUI, assistant-ui,
AI Elements and AI Elements Vue. All are rewritten with the template's tokens (details in
`THIRD_PARTY_NOTICES.md`).

`npx create-bodyshell new component <name> --title <English> --title-fr <French> --description <what it is for>`
writes a new one in this shape: its file, its texts in both languages (read with `t()`) and, when the project has
the gallery, its section there.

<!-- @bodyshell:if gallery -->
The Components page shows them by family, in the current theme, and keeps the family in the address
(`#/components?family=controls`).
<!-- @bodyshell:end -->

- **Settings (core)**: `MenuSelect`, `SliderControl`, `SwitchControl`, `SettingsCard`, `AppDialog`,
  `AppTooltip`, `ToastHost`
<!-- @bodyshell:if controls -->
- **Controls**: `AppButton`, `ToggleButton`, `SegmentedControl`, `CheckboxControl`, `RadioGroup`,
  `RatingControl`, `AppList`
- **Fields**: `TextField`, `TextArea`, `NumberField`, `ComboBox`, `TagsInput`, `PinInput`
- **Display**: `AppBadge`, `AppAlert`, `AppAvatar`, `ProgressBar`, `AppSpinner`, `SkeletonBlock`, `KbdKey`,
  `AppSeparator`, `AppCard`, `DataTable`, `EmptyState`, `ScrollArea`
- **Navigation**: `AppTabs`, `AppBreadcrumb`, `AppPagination`, `AppAccordion`, `AppCollapsible`, `AppStepper`
- **Overlays**: `ConfirmDialog`, `AppSheet`, `DropdownMenu`, `ContextMenu`, `AppPopover`, `HoverCard`,
  `CommandPalette`
<!-- @bodyshell:end -->
<!-- @bodyshell:if agents -->
- **AI and agents**: `PromptInput`, `AttachmentList`, `ModelSelector`, `MessageQueue`, `SuggestionChips`,
  `ChatMessage`, `MessageBranches`, `MessageScroller`, `MessageActions`, `ResponseStream`, `ThinkingLoader`,
  `ReasoningBlock`, `AgentActivity`, `TodoList`, `CheckpointMark`, `ToolCall`, `ToolApproval`, `QuestionCard`,
  `CodeBlock`, `FileDiff`, `TerminalBlock`, `FileTree`, `StackTrace`, `TestResults`, `CitationMarker`,
  `SourceList`, `ContextMeter`
<!-- @bodyshell:end -->
<!-- @bodyshell:if usage -->
- **Providers and quotas**: `ProviderIcon`, `UsageBar`, `UsageCard`, `UsageGroup`, `QuotaBanner`
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->
- **Glass**: `GlassStage`, `GlassConfig`, `GlassSwap`, `GlassButton`, `GlassActionButton`, `GlassButtonGroup`,
  `GlassButtonGroupBody`, `GlassButtonGroupItem`, `GlassSlideToConfirm`, `GlassTabs`, `GlassSwitch`,
  `GlassCheckbox`, `GlassSlider`, `GlassCard`, `GlassBadge`, `GlassInput`, `GlassDialog`, `GlassSelect`,
  `GlassDropdownMenu`, `GlassPopover`, `GlassMenu`, `GlassSearch`, `GlassAccordion`, `GlassAccordionTiles`,
  `GlassToast`, `GlassSweep`
<!-- @bodyshell:end -->

How to use them:

- A component can be copied to another project along with the files it imports. Shared files live in
  `src/components/ui/shared/`: the style sheets `popup.css` (menus, tooltips, lists), `dialog.css` (dialogs and
  sheets), `field.css` (labelled fields) and `agent.css` (icon button, shimmering text, code box, fold), and the
  modules `clipboard.ts` (copy), `highlight.ts` (code colouring), `ansi.ts` (terminal colours) and
  `providers.ts` (provider marks).
- Lists are passed as props (`tabs`, `items`, `options`, `steps`, `columns`) and content as named slots.
  `AppTabs` and `AppAccordion` name a panel's slot after the `value` of its entry; `DataTable` draws a cell with
  the `cell-<key>` slot when there is one.
- In `AppPopover`, `HoverCard`, `ContextMenu`, `DropdownMenu` and `AppTooltip`, the default slot is the element
  that opens them: it must be a single element.
- Texts read by a screen reader are props (`label`, `emptyText`, `confirmLabel`); left out, they come from the
  messages in `src/i18n/`, in the current language.
- `CommandPalette` sets no shortcut of its own: open it from your own key handler, such as Ctrl+K.
- `npx create-bodyshell add`, `show` and `list --components` also know a component by the name every windowed
  Bodyshell template gives it: `checkbox`, `switch`, `slider`, `select`, `textarea`, `toast`, `table`, `kbd` and
  `skeleton` stand for `CheckboxControl`, `SwitchControl`, `SliderControl`, `MenuSelect`, `TextArea`, `ToastHost`,
  `DataTable`, `KbdKey` and `SkeletonBlock`.
- `useToasts().notify(text, tone, options)` shows a toast: `tone` is `info`, `success`, `warning` or
  `danger`; `options.action` (`{ label, run }`) adds a button, and `options.durationMs` sets how long it stays
  (4 s, 8 s with an action, 0 until closed). A toast waits while the pointer or the focus is on it, and never
  takes the focus.
<!-- @bodyshell:if controls -->
- `DataTable`: with `maxHeight`, the rows scroll under a header that stays in sight; a `sortable` column sorts
  from its header (`v-model:sort`; `sortBy` names the field to sort by when it is not the one shown); with
  `selectable`, the mouse, the arrows, Home, End, Page Up and Page Down select a row (`v-model:selected` holds its
  key).
- `TextArea` grows with its text from `rows` to `maxRows` lines, then scrolls.
- `CheckboxControl` takes `'indeterminate'` for mixed; a click on a mixed box ticks it.
- In `DropdownMenu` and `ContextMenu`, an item with `checked` is one that is on or off (picking it reports its id:
  flip the value), and `shortcut` shows its keys at the end of the row. The menu does not set the shortcut.
<!-- @bodyshell:end -->

The behaviours above were checked by hand in a browser on 2026-12-05, with the mouse and the keyboard, in the
light and the dark theme. With the gallery, `npm run test:components` now checks those of the 24 base components
in Chromium.

A component's style is scoped to its file (`<style scoped>`). Two cases step out of that: what renders in a
portal (menus, dialogs) has a `<style>` block without `scoped`, and parts that a Reka UI primitive draws deep
inside are styled with `:deep()` from the component's root, as in `RatingControl`.

Not taken from SIGMA-UI: charts, calendars and date fields, carousel, colour picker, drawer, menu bar,
navigation menu, resizable panels and sidebar. Reka UI provides the primitives for most of them.

Two pitfalls met while writing these components:

- `src/styles/theme.css` declares global classes (`.stack`, `.card`, `.panel`, `.shell`). A component that
  names its block the same way inherits them despite `scoped`: pick another name, such as `.stack-trace`.
- With vue-tsc 3.3, a string holding `//` inside a template expression (a URL, for instance) makes the
  constants used further down lose their type. Keep such strings in script constants.

<!-- @bodyshell:if agents -->
### AI and agent components

None of them calls a model: each one shows the state it is given, and the app updates it as its own stream
goes.

- `PromptInput`: Enter sends (`submit`), Shift+Enter adds a line; `loading` turns the send button into a stop
  button (`stop`). `actions` fills the add menu; the `attachments`, `tools` and `toolbar` slots take
  attachments and other controls, such as `ModelSelector`.
- `AttachmentList`: three layouts (`grid`, `inline`, `list`); an item carries `progress` while it uploads or
  `error` if that fails, and `removable` adds the button that removes it.
- `ModelSelector`: a searchable list grouped by provider with its icon (`v-model`); `efforts` adds the
  reasoning effort menu (`v-model:effort`).
- `MessageScroller`: stays on the latest message while the reader is there, lets go as soon as they scroll up,
  and offers a button to come back.
- `ResponseStream`: takes the text received so far in `text` and `status` (`streaming`, `complete`, `error`);
  a screen reader hears it once, at the end.
- `ThinkingLoader` and `ReasoningBlock`: the first steps through phases and stops on the elapsed time
  (`done`); the second opens while the model thinks (`streaming`), measures the time and folds at the end,
  unless the reader touched the fold (`autoClose`).
- `AgentActivity`, `TodoList`, `ToolCall`, `FileDiff`: foldable blocks; the first two fold by themselves once
  the work is done (`collapseOnComplete`).
- `ToolApproval` and `QuestionCard`: the agent asks for permission or asks a question. Once answered
  (`status`, `answer`), the card shrinks to a line that stays in the conversation.
- `MessageBranches`, `MessageQueue`, `CheckpointMark`: switch between versions of an answer, see and edit
  queued messages, go back to an earlier state of the conversation.
- `CodeBlock`: colours code with `shared/highlight.ts`, a small tokenizer without grammars (ts, tsx, js, json,
  css, bash, python, yaml, toml). For other languages, plug in a highlighter instead.
- `TerminalBlock`: shows a command's output with its ANSI colours, follows new lines while the reader is at the
  bottom, and shows the exit code.
- `FileTree`, `StackTrace`, `TestResults`: the tree of touched files with their added and removed lines, an
  `error.stack` trace split into calls (library calls dimmed), and test suites, where failing ones open by
  themselves.
- `CitationMarker` and `SourceList`: a mark in the text and the list of sources it points to.
- `ContextMeter`: the ring warns at 80% of the limit and alerts at 95% (`warnAt`, `dangerAt`).

Not included: anything that needs another library or a service (Markdown rendering, Mermaid diagrams, maths,
maps, charts, web preview, code sandbox), voice (dictation, speech, transcription), flow canvases, the
conversation list, image generation, the cost meter, and affectUI Pro items, which are paid.
<!-- @bodyshell:end -->

<!-- @bodyshell:if usage -->
### Provider and quota components

- `ProviderIcon`: a provider's mark among the sixteen of `shared/providers.ts` (OpenAI, Codex, Anthropic,
  Claude, Claude Code, Gemini, Antigravity, Grok, xAI, Cursor, Mistral, DeepSeek, Meta, GitHub Copilot, Ollama,
  OpenRouter), in the text colour or, with `colored`, in the provider's. An unknown provider shows its initial.
  To add one, copy its mark's path from Lobe Icons.
- `UsageBar`: the bar alone, filled up to `value` and hatched beyond, with a pace tick (`marker`, the share of
  the period already gone) and the time before it resets (`reset`).
- `UsageCard`: the bar with its label, percentage and trend (`trend`).
- `UsageGroup`: a provider's cards under its name, icon (`icon` slot) and colour (`color`), which the bars take
  up.
- `QuotaBanner`: what is left of a quota (`used`, `limit`) and the time before it comes back (`resetsIn`). The
  banner turns orange from `warnAt` (90% by default) and red once the quota is spent; `action` adds a button,
  which takes the accent colour from the warning on.

Provider marks belong to their owners: they name a service and are not there to dress up the app. No component
reads an account: the figures come from the app.
<!-- @bodyshell:end -->

<!-- @bodyshell:if glass -->
### Liquid glass components

`GlassStage` is a stage: what its slot holds is what the glass lies over, and the glass components inside it
draw on one canvas over a picture of it, in WebGL2 (one context for the whole page). The glass bends,
magnifies, splits and frosts that picture, and lights where it is pressed. On the stage: `GlassButton` (two
buttons pulled together melt into one), `GlassActionButton`, `GlassButtonGroup` with its bodies
(`GlassButtonGroupBody`) and items (`GlassButtonGroupItem`), `GlassSlideToConfirm`, `GlassTabs`,
`GlassSwitch`, `GlassCheckbox`, `GlassSlider`, `GlassCard`, `GlassBadge`, `GlassInput` (its clear button pinches
off as a droplet), `GlassDialog`, `GlassSelect` (its list swells out of the button, held by a neck),
`GlassDropdownMenu`, `GlassPopover`, `GlassMenu` (with a submenu), `GlassSearch` (its layers bud off as
droplets), `GlassAccordion` (pills that grow into cards), `GlassAccordionTiles`, `GlassToast` (the stage leans in
and ripples as a toast arrives) and `GlassSweep` (a wave of colour turns the stage to its new page). `GlassSwap`
changes a label letter by letter (`text`), or as one piece (what its slot holds, an icon for instance, told apart
by `swapKey`). The dialog, the toasts and the pill accordion cover or stand in the corner of their stage: put
them straight in their `GlassStage`. The popups and the dialog open inside their stage, which clips them. The
engine is plain TypeScript in `src/components/ui/shared/glass/`, and so is what each component puts on its stage
(`shared/glass/parts/`).

- A stage's lens takes a `preset` (clear, frosted or thick) and a `lens` that sets any of its six settings (bend
  at the rim, magnify, colour split, frost, tint, bevel width); `:pull="false"` keeps held glass in place.
  `GlassConfig` gives every stage and label inside it these defaults and the tempo of label changes. The
  gallery's Glass tab opens on a panel of these settings, as the kit's demo does.
- `GlassTabs`, `GlassSwitch`, `GlassCheckbox`, `GlassSlider`, `GlassInput`, `GlassSelect` and both accordions
  take `v-model`, or hold their own value from `defaultValue` or `defaultChecked`; `GlassDialog` takes
  `v-model:open`. `GlassActionButton` runs `onAction`, `GlassSlideToConfirm` runs `onConfirm` and `GlassSweep`
  runs `onAction`: each stays busy until the promise they return settles. Their texts are props (`label`,
  `labels`, `text`, `title`); a menu's items carry their label, icon and `onSelect`.
- The accordions take each item's content in the slot named after its value. `GlassToast` shows news through
  `notify()` on a template ref; `GlassSweep` emits `turn` when the page should change under the wave, and its
  template ref's `turn()` sweeps the stage from a side.
- The colours come from the theme's tokens: `color`, `ink` and `dot` take any CSS colour, `hsl(var(--accent))`
  by default.

The picture is the stage's markup and the app's stylesheets painted as an SVG image; images and anything loaded
from another address do not show in it. It is taken again when the stage changes size, when what lies under the
glass changes and when the theme changes. The glass is tinted white in a light theme and black in a dark one.
Without WebGL2, or when the picture cannot be read back (WebKit, the web view of the desktop shell on macOS and
Linux, may refuse a canvas that drew an SVG image), the stage sets `data-glass="css"` and the components fall
back on CSS blur. The motion values are those of the liquid-glass kit and Glass HQ's liquid-glass, and the
sweep's wave follows Distortion Waves (see `THIRD_PARTY_NOTICES.md`).
<!-- @bodyshell:end -->

## Translations

The app speaks English and French, with [vue-i18n](https://vue-i18n.intlify.dev/). Settings › General ›
Language picks one, or "System" to follow the device; the choice is saved in `localStorage`.

- `src/i18n/en.ts` holds every message and is the reference: `src/i18n/fr.ts` must have the same keys, and
  `vue-tsc` reports a missing one.
- In a component: `const { t, n } = useI18n()`, then `t('home.localDisk')`, `t('agents.queue.title', count)`
  for a plural (`"{n} message queued | {n} messages queued"`), `n(0.62, 'percent')` for a percentage.
- A component prop that holds a text (`label`, `placeholder`, `emptyText`…) overrides its message.
- To add a language, copy `fr.ts` to, say, `de.ts`, translate it, and add it to `LANGUAGES` and `messages` in
  `src/i18n/index.ts`.
<!-- @bodyshell:if gallery -->
- The gallery's sample content (conversations, tables, code) is in English only; its titles follow the
  language.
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
- **Keyboard**: arrows move the selection, Backspace or Alt+Left back, Alt+Right forward, Alt+Up parent folder,
  F5 refresh.

Where the files come from:

- In the desktop shell, the Rust commands of `src-tauri/src/files.rs` read the disk (`src/files/tauriSource.ts`
  calls them). "Copy path" and "Show in the file manager" are there too.
- In a browser, the File System Access API reads a folder the user picks, and everything under it
  (`src/files/browserSource.ts`). Chrome and Edge have it; Firefox and Safari do not, and the page says so.
- `src/files/source.ts` picks one; `src/files/useFileBrowser.ts` holds the state (history, sorting, filter,
  selection, preview) and works with either.

To add a kind of file, add its extension to `EXTENSIONS` in `src/files/kinds.ts`, and its icon to `ICONS`. The
browser reads and opens; copying, moving, renaming and deleting, a recycle bin and thumbnails are the natural next
steps (new commands in `files.rs`, new methods on `FileSource`).
<!-- @bodyshell:end -->

## Adding a page

`npx create-bodyshell new page <name> --title <English> --title-fr <French> --icon <Lucide icon>` takes these steps
and writes above the lines that mark where a page goes (`New pages above (create-bodyshell new page).` and the
like): keep them. By hand:

1. Create the component in `src/pages/`.
2. Add its id to the `PageId` type (`src/appearance/types.ts`) and to `PAGE_IDS`
   (`src/appearance/defaults.ts`): the page then has its own overlay settings.
3. Give it a name in every language: `pages.<id>` in `src/i18n/en.ts` and `src/i18n/fr.ts`.
4. Declare its route in `src/router.ts`, with `meta.page`.
5. Add its link in `src/layouts/NavRail.vue`.

## Renaming the app

`create-bodyshell` already gave the app its name. To change it later, the name appears in `index.html`,
`src/layouts/WindowBar.vue`, `src/components/HomeView.vue`, `src/pages/SettingsPage.vue`, `package.json`, the
`STORAGE_KEY` of `src/appearance/defaults.ts` and the `STORAGE_KEY` of `src/i18n/index.ts`.
<!-- @bodyshell:if desktop -->
For the desktop shell, it also appears in `src-tauri/tauri.conf.json` (`productName`, `identifier`, window
title) and `src-tauri/Cargo.toml`.
<!-- @bodyshell:end -->

<!-- @bodyshell:if desktop -->
## Tauri desktop shell

The `src-tauri/` folder opens the app in a frameless 1280 × 720 window. The template's title bar moves the
window and shows its minimize, maximize and close buttons; those buttons do not show in a browser.

```bash
npm run tauri:dev      # needs Rust and, on Windows, the C++ build tools and WebView2
npm run tauri:build
```

To change the icon: `npm run tauri icon path/to/icon.png`. To drop the desktop shell, start the project with
`--without desktop`, or delete `src-tauri/`, `src/platform/window.ts`, the `@tauri-apps/*` packages, the
`tauri*` scripts and the window buttons in `src/layouts/WindowBar.vue`.
<!-- @bodyshell:end -->

## Third-party licences

The template is under the MIT licence (`LICENSE`). Details and the notices to keep are in
`THIRD_PARTY_NOTICES.md`.

| Part | Licence |
| --- | --- |
| SIGMA-UI (component catalogue and styles) | MIT |
| Components written after affectUI (free items), beUI, assistant-ui and the shadcn/ui registry | MIT |
| Components written after AI Elements (Vercel) and AI Elements Vue | Apache-2.0 |
| Provider marks, paths from Lobe Icons | MIT, marks of their owners |
| Vue, Vue Router, Pinia, Vite, vue-i18n, Oxlint, Oxfmt | MIT |
| Reka UI | MIT |
| Lucide | ISC |
| Tauri | MIT or Apache-2.0 |

<!-- @bodyshell:if files && desktop -->
The file browser's Rust commands also use the sysinfo and open crates (MIT).
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->
The liquid glass components port the liquid-glass kit and Glass HQ's liquid-glass, and the engine's sweep
follows Distortion Waves; all three are under the MIT licence.
<!-- @bodyshell:end -->
