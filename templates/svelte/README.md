# Bodyshell UI

A Svelte 5 app with the Bodyshell look: dark or light theme, an accent color, a frosted overlay with grain and
blend modes, filters, font choice and a full settings page. Started from the `svelte` template of
[Bodyshell](https://github.com/devohmycode/bodyshell).

## Getting started

```bash
npm install
npm run dev        # http://127.0.0.1:1420
npm run build      # type-checks (warnings fail too), then builds into dist/
npm run check      # type-checks only
npm run lint       # Oxlint; a warning fails
npm run format     # formats the code with Oxfmt; format:check only checks
```

A new project may need one `npm run format` first: leaving modules out can leave a few lines the formatter would join.

Node 22.12 or newer.

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To
start another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack svelte --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` | `core`, `desktop` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | title bar, navigation rail, home and settings pages, theme tokens, accent color, frosted overlay, appearance settings, English and French (always there) |
| `desktop` | the Tauri 2 desktop shell in `src-tauri/` |
| `controls` | 38 general components: buttons, fields, lists, menus, dialogs, tabs, tables, cards… |
| `glass` | 26 liquid glass components drawn in WebGL2: a stage and its settings, and on it buttons, controls, fields, menus, a dialog, accordions, toasts and a sweep |
| `gallery` | the Components page that shows every kept component (needs `controls`) |

A module left out can be added later, from the project folder. The command regenerates the template with and
without the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add controls
```

## What is inside

| Part | Where |
| --- | --- |
| Shell: title bar, navigation rail (it unfolds to show the page names), content area | `src/layouts/` |
| Pages: Home, Settings | `src/pages/` |
| Routes (the address after `#`) | `src/router.svelte.ts` |
| Theme tokens (HSL colors, radii, sizes) | `src/styles/theme.css` |
| Appearance settings: types, defaults, lists | `src/appearance/` |
| Settings state and saving | `src/stores/appearance.svelte.ts` |
| Frosted overlay, grain, blending | `src/components/VisualOverlay.svelte` |
| Toasts, idle watch | `src/lib/` |
| Components | `src/components/ui/` |
| Translations (English, French) | `src/i18n/` |

<!-- @bodyshell:if gallery -->
The Components page and its gallery are in `src/pages/ComponentsPage.svelte` and `src/pages/gallery/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
The Tauri 2 desktop shell is in `src-tauri/`.
<!-- @bodyshell:end -->

### Stack

Svelte 5 with runes, TypeScript, Vite, Lucide icons, and Bits UI for the components that need keyboard and focus
handling (dialogs, menus, tabs, lists, compound fields). The router, the translations and the settings store are
small modules of the template, written with runes; there is no other library. Styling is plain CSS with
variables; there is no Tailwind and no preprocessor.

## Theme

`docs/tokens.md` lists every colour with its light and dark values, its line and the texts that must stay readable
on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a change.
With the default accent, every pair reaches 4.5:1 in both themes, since `--danger`, `--success` and `--warning`
also colour text: keep it so when you change a colour. In the dark theme the accent is light, so the text on it is
near-black.

Colors are HSL triplets in `src/styles/theme.css`, under `:root` for the light theme and `:root.dark` for the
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

The accent comes from the settings: the store sets `--accent-h` and `--accent-s` (the hue and saturation of the
chosen color) on `<html>`, and each theme gives the lightness, so one accent reads well on both. The swatches are
`ACCENTS` in `src/appearance/catalog.ts`. The theme fixes the accent's lightness, not how bright it looks: in the
dark theme, the text on the blue and pink swatches reads 4.8:1 to 5:1, and on the violet one 4:1.

## Appearance settings

Settings are saved in `localStorage` under the key `bodyshell-ui.appearance`, which carries the app's name: two
apps made from the template do not share their settings. Their defaults are in `src/appearance/defaults.ts`.

| Setting | Default |
| --- | --- |
| Theme | dark (also: light, system) |
| Accent color | slate `#6b8694`, six other swatches or any color |
| Interface font | system font |
| Overlay: blur, opacity, grain, grain scale | 64 px, 15%, 5%, 0.5 |
| Home overlay: blur, opacity | 32 px, 8% |
| Blend mode | normal, 15 modes to pick from |
| Filters: brightness, contrast, dialog blur | 100%, 100%, 8 px |
| Same settings on every page | yes |
| Page names in the navigation rail | hidden |
| Spacing | standard (also: compact, spacious) |
| Corners | the theme's (also: square, rounded) |
| Motion | full (also: reduced, off) |
| Surfaces | automatic (also: opaque, tinted, frosted glass) |

The "List fonts" button reads the installed fonts with the Local Font Access API of Chromium browsers, once the
user agrees. Where the API is missing, the button does not show and the short list stays.

The last four come first on the Appearance page, in the **Interaction settings** card, with a sample panel and a
button that resets them alone. They are saved under `interactions` (`density`: `standard`, `compact`, `roomy`;
`corners`: `theme`, `square`, `round`; `motion`: `full`, `reduced`, `off`; `surface`: `auto`, `opaque`,
`tinted`, `glass`). The system's own preferences win without changing what is saved: when it asks to reduce
motion, Full motion becomes Reduced; when it asks for more contrast, forced colours or reduced transparency, or when
Frosted glass is chosen in a browser without `backdrop-filter`, surfaces are opaque. Automatic leaves the theme's
surfaces as they are. `src/interactions.ts` reads these settings and sets `data-density`, `data-corners`,
`data-motion` and `data-surface` on `<html>`, which `src/interactions.css` styles.

Ctrl+K (or ⌘K), or the **Commands · Ctrl+K** button of that card, opens the command dialog: type to filter, ↑ ↓ to
choose, Enter to run, Esc to close; the focus goes back where it was. Its commands are Use dark theme, Use light
theme, Use compact spacing, Reduce motion, Make surfaces opaque, and Reset interaction settings, which is listed only
while the interaction settings are on screen. It does not open over another dialog or menu. The commands are buttons
in `src/layouts/AppShell.svelte` (`runCommand`).
<!-- @bodyshell:if gallery -->
While the Components page shows its overlays, Ctrl+K opens the command palette sample there instead.
<!-- @bodyshell:end -->

## Components

Each component is one file in `src/components/ui/`, driven by props, with no dependency beyond Svelte, Bits UI
and Lucide. They are the Svelte versions of the `vue` template's components, whose families follow the catalogue
of [SIGMA-UI](https://github.com/sigma-hub/sigma-ui) (details in `THIRD_PARTY_NOTICES.md`).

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
  `AppSeparator`, `DataTable`, `AppCard`, `EmptyState`, `ScrollArea`
- **Navigation**: `AppTabs`, `AppBreadcrumb`, `AppPagination`, `AppAccordion`, `AppCollapsible`, `AppStepper`
- **Overlays**: `ConfirmDialog`, `AppSheet`, `DropdownMenu`, `ContextMenu`, `AppPopover`, `HoverCard`,
  `CommandPalette`
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->
- **Glass**: `GlassStage`, `GlassConfig`, `GlassSwap`, `GlassButton`, `GlassActionButton`, `GlassButtonGroup`,
  `GlassButtonGroupBody`, `GlassButtonGroupItem`, `GlassSlideToConfirm`, `GlassTabs`, `GlassSwitch`,
  `GlassCheckbox`, `GlassSlider`, `GlassCard`, `GlassBadge`, `GlassInput`, `GlassDialog`, `GlassSelect`,
  `GlassDropdownMenu`, `GlassPopover`, `GlassMenu`, `GlassSearch`, `GlassAccordion`, `GlassAccordionTiles`,
  `GlassToast`, `GlassSweep`
<!-- @bodyshell:end -->
<!-- @bodyshell:if controls -->

They include the 24 base components every windowed template offers (`docs/gui-components.md` in the Bodyshell
repository). Where a component has another name here, `create-bodyshell add`, `show` and `list --components` find
it under the common name too: `checkbox` (`CheckboxControl`), `switch` (`SwitchControl`), `slider`
(`SliderControl`), `select` (`MenuSelect`), `textarea` (`TextArea`), `toast` (`ToastHost`), `table`
(`DataTable`), and, among the recommended ones, `kbd` (`KbdKey`) and `skeleton` (`SkeletonBlock`).

The template has no test runner, so its components are checked by hand in a browser. `DataTable` was on
2026-12-05, with the keyboard and the mouse, in both themes: the header stays in sight while the rows scroll, a
click or Enter on a header sorts and a second one reverses, and a click or the arrow keys (Page Up and Down, Home
and End too) select a row, which a single Tab stop reaches.
<!-- @bodyshell:end -->

How to use them:

- A value the component changes is a bindable prop: `<SwitchControl bind:checked={on} label="…" />`,
  `<MenuSelect bind:value={choice} options={…} label="…" />`, `<AppDialog bind:open={shown} …>`. Each one also
  takes a callback (`onchange`) for when a binding does not fit.
- Lists are passed as props (`tabs`, `items`, `options`, `steps`, `columns`) and content as snippets.
  `AppTabs` and `AppAccordion` draw a panel with their `panel` snippet, which receives the entry's `value`;
  `DataTable` draws a cell with its `cell` snippet when there is one (it receives `key`, `row` and `value`).
- `DataTable` sorts by a column marked `sortable` from its header (`sortValue` gives what it sorts by when the
  field is not it; `bind:sort` holds the order). With `selectable`, a click or the arrow keys select a row
  (`bind:selected` holds its `rowKey`). Past `maxHeight`, the rows scroll under the header.
- `AppTooltip`, `AppPopover`, `HoverCard`, `DropdownMenu` and `ContextMenu` open from an element that the caller
  draws in their `trigger` snippet, with the props it is handed:
  `{#snippet trigger(props)}<button {...props}>…</button>{/snippet}`.
- Texts read by a screen reader are props (`label`); left out, they come from the messages in `src/i18n/`, in
  the current language.
- Shared style sheets live in `src/components/ui/shared/`: `popup.css` (menus, lists), `dialog.css` (dialogs
  and sheets) and `field.css` (labelled fields).

A component's style is scoped to its file. What renders in a portal (menus, dialogs, tooltips) and the parts a
Bits UI primitive draws take `:global(…)` rules, as in `MenuSelect`.

`src/styles/theme.css` declares global classes (`.stack`, `.card`, `.panel`, `.shell`). A component that names
its block the same way inherits them: pick another name.

<!-- @bodyshell:if glass -->
### Liquid glass components

`GlassStage` is a stage: what it holds is what the glass lies over, and the glass components inside it draw on
one canvas over a picture of it, in WebGL2 (one context for the whole page). The glass bends, magnifies, splits
and frosts that picture, and lights where it is pressed. On the stage: `GlassButton` (two buttons pulled
together melt into one), `GlassActionButton`, `GlassButtonGroup` with its bodies (`GlassButtonGroupBody`) and
items (`GlassButtonGroupItem`), `GlassSlideToConfirm`, `GlassTabs`, `GlassSwitch`, `GlassCheckbox`,
`GlassSlider`, `GlassCard`, `GlassBadge`, `GlassInput` (its clear button pinches off as a droplet),
`GlassDialog`, `GlassSelect` (its list swells out of the button, held by a neck), `GlassDropdownMenu`,
`GlassPopover`, `GlassMenu` (with a submenu), `GlassSearch` (its layers bud off as droplets), `GlassAccordion`
(pills that grow into cards), `GlassAccordionTiles`, `GlassToast` (the stage leans in and ripples as a toast
arrives) and `GlassSweep` (a wave of colour turns the stage to its new page). `GlassSwap` changes a label letter
by letter (`text`), or as one piece (its children, an icon for instance, told apart by `swapKey`). The dialog,
the toasts and the pill accordion cover or stand in the corner of their stage: put them straight in their
`GlassStage`. The popups and the dialog open inside their stage, which clips them. The engine is plain
TypeScript in `src/components/ui/shared/glass/`, and so is what each component puts on its stage
(`shared/glass/parts/`).

- A stage's lens takes a `preset` (clear, frosted or thick) and a `lens` that sets any of its six settings (bend
  at the rim, magnify, colour split, frost, tint, bevel width); `pull={false}` keeps held glass in place.
  `GlassConfig` gives every stage and label inside it these defaults and the tempo of label changes. The
  gallery's Glass tab opens on a panel of these settings, as the kit's demo does.
- `GlassTabs`, `GlassSlider`, `GlassInput`, `GlassSelect` and both accordions take `bind:value`, `GlassSwitch`
  and `GlassCheckbox` take `bind:checked`, each with an `onchange` callback (`GlassInput` hears its input's own
  `oninput`); left unbound, they hold their own value from `defaultValue` or `defaultChecked`. `GlassDialog` takes `bind:open`; the popover and the menus tell
  `onopenchange`. `GlassActionButton` runs `onaction`, `GlassSlideToConfirm` runs `onconfirm` and `GlassSweep`
  runs `onaction`: each stays busy until the promise it returns settles. Their texts are props (`label`,
  `labels`, `text`, `title`); a menu's items carry their label, icon and `onselect`.
- `GlassButtonGroupItem` takes its icon in its `icon` snippet, `GlassSlider` its icons in `start` and `end`,
  `GlassInput` its icon in `icon`; the dialog, the popover and the dropdown menu draw their button from their
  `trigger` snippet. The accordions draw each item's content with their `panel(value)` snippet. `GlassButton`,
  `GlassActionButton`, `GlassButtonGroupItem` and `GlassSweep` pass any attribute of a `<button>` on to it
  (`onclick`, `aria-label`…), and `GlassInput` any attribute of an `<input>`.
- `GlassToast` shows news through its `notify()`, and `GlassSweep` turns the stage from a side through its
  `turn()`, both reached with `bind:this`; `GlassSweep` calls `onturn` when the page should change under the
  wave.
- The colours come from the theme's tokens: `color`, `ink` and `dot` take any CSS colour, `hsl(var(--accent))`
  by default.
- A glass component outside a `GlassStage` throws. What a component puts on its stage is a plain object, never
  `$state`: the stage moves it on every frame.

The picture is the stage's markup and the app's stylesheets painted as an SVG image; images and anything loaded
from another address do not show in it. It is taken again when the stage changes size, when what lies under the
glass changes and when the theme or the accent changes; a stage with no size (hidden, or in a closed panel) waits
until it has one. The glass is tinted white in a light theme and black in a dark one. Without WebGL2, or when the
picture cannot be read back (WebKit, the web view of the desktop shell on macOS and Linux, may refuse a canvas
that drew an SVG image), the stage sets `data-glass="css"` and the components fall back on CSS blur. The motion
values are those of the liquid-glass kit and Glass HQ's liquid-glass, and the sweep's wave follows Distortion
Waves (see `THIRD_PARTY_NOTICES.md`).
<!-- @bodyshell:end -->

## Translations

The app speaks English and French. Settings › General › Language picks one, or "System" to follow the device;
the choice is saved in `localStorage`.

- `src/i18n/en.ts` holds every message and is the reference: `src/i18n/fr.ts` must have the same keys, and
  `npm run check` reports a missing one. Message keys are typed: `t('home.sample')` with a key that does not
  exist does not compile.
- In a component: `import { t } from '@/i18n/index.svelte'`, then `t('home.sample')`,
  `t('appearance.fontsListed', { n: 3 })` for a plural (`"{n} installed font | {n} installed fonts"`),
  `formatPercent(0.62)` for a percentage. The text follows a change of language by itself.
- To add a language, copy `fr.ts` to, say, `de.ts`, translate it, and add it to `LANGUAGES` and `catalogs` in
  `src/i18n/index.svelte.ts`.
<!-- @bodyshell:if gallery -->
- The gallery's sample content is in English only; its titles follow the language.
<!-- @bodyshell:end -->

## Adding a page

1. Create the component in `src/pages/`.
2. Add its id to the `PageId` type (`src/appearance/types.ts`) and to `PAGE_IDS`
   (`src/appearance/defaults.ts`): the page then has its own overlay settings.
3. Give it a name in every language: `pages.<id>` in `src/i18n/en.ts` and `src/i18n/fr.ts`.
4. Declare its route in `ROUTES`, in `src/router.svelte.ts`.
5. Add its link in `src/layouts/NavRail.svelte`.

## Renaming the app

`create-bodyshell` already gave the app its name. To change it later, the name appears in `index.html`,
`src/layouts/WindowBar.svelte`, `src/pages/HomePage.svelte`, `src/pages/SettingsPage.svelte`, `package.json`,
the `STORAGE_KEY` of `src/appearance/defaults.ts` and the `STORAGE_KEY` of `src/i18n/index.svelte.ts`.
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
`tauri*` scripts and the window buttons in `src/layouts/WindowBar.svelte`.
<!-- @bodyshell:end -->

## Third-party licences

The template is under the MIT licence (`LICENSE`). Details and the notices to keep are in
`THIRD_PARTY_NOTICES.md`.

| Part | Licence |
| --- | --- |
| SIGMA-UI (component catalogue and styles) | MIT |
| Svelte, Vite, Oxlint, Oxfmt | MIT |
| Bits UI | MIT |
| Lucide | ISC |
| Tauri | MIT or Apache-2.0 |
<!-- @bodyshell:if glass -->

The liquid glass components port the liquid-glass kit and Glass HQ's liquid-glass, and the engine's sweep
follows Distortion Waves; all three are under the MIT licence.
<!-- @bodyshell:end -->
