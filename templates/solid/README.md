# Bodyshell Solid

A SolidJS app with the Bodyshell look: colour tokens in OKLCH, 32 light and dark themes, a blurred veil with grain,
a title bar over a resizable sidebar, settings in English and French, and components built on Kobalte. Started from
the `solid` template of [Bodyshell](https://github.com/devohmycode/bodyshell).

## Getting started

```bash
npm install
npm run dev              # http://127.0.0.1:1420
npm run build            # type-checks, then builds into dist/
npm run lint             # Oxlint; a warning fails
npm run format           # formats the code with Oxfmt; format:check only checks
npm run check:messages   # every text translated and used, none written in the code
```

A new project may need one `npm run format` first: leaving modules out can leave a few lines the formatter would join.

Node 22.12 or newer.
<!-- @bodyshell:if desktop -->
The desktop shell also needs Rust and the [Tauri 2 prerequisites](https://tauri.app/start/prerequisites/) (on
Windows, the C++ build tools and WebView2).
<!-- @bodyshell:end -->

`npx create-bodyshell verify` runs the checks of this project (`npm run build`, then `npm run check:messages`) and
the contrast of the colour pairs in `tokens.json`.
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
npm create bodyshell@latest my-app -- --stack solid --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` (default) | `core`, `desktop` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | title bar, sidebar, Home, Settings and About pages, theme tokens and themes, veil, appearance and language settings, English and French, and five components (always there) |
| `desktop` | the Tauri 2 desktop shell in `src-tauri/`, with the window's buttons in the title bar |
| `controls` | 27 general components: dialogs, fields, cards, tabs, switches, radio buttons, sliders, lists, tables, notifications, tooltips, popovers, progress… |
| `glass` | 23 liquid glass components drawn in WebGL2: a stage, and buttons, controls, fields, menus, a dialog, accordions, toasts and a sweep on it |
| `gallery` | the Components page that shows every kept component (needs `controls`) |

A module left out can be added later, from the project folder. The command regenerates the template with and
without the module and applies the difference with `git apply --3way`, so commit your work first:

```bash
npx create-bodyshell add controls
```

Without `desktop` (`--without desktop`), the app is a plain web app: no `src-tauri/`, no Tauri packages, no window
buttons.

## What is inside

| Part | Where |
| --- | --- |
| Start: the look follows the preferences, the routes (the address after `#`) | `src/main.tsx` |
| Shell: title bar, sidebar beside the page (Ctrl+B, its edge sets its width), small-screen sidebar | `src/Layout.tsx`, `src/TitleBar.tsx`, `src/Sidebar.tsx` |
| The pages the sidebar lists and the title bar names | `src/navigation.ts` |
| Pages: Home, Settings, About | `src/pages/` |
| The app's name, its mark and its storage prefix | `src/app.ts` |
| Preferences, kept in `localStorage` | `src/preferences.ts` |
| Theme tokens, light and dark | `src/components/ui/theme.css` |
| Themes: built-in palettes, the 31 bundled themes, colour maths, the theme in use | `src/theme/` |
| Veil: its settings and the layer that draws it | `src/visualEffects.ts`, `src/VisualEffects.tsx`, `src/visualEffects.css` |
| Settings sections | `src/settings/` |
| Translations (English, French) | `src/i18n/` |
| The check of the texts | `scripts/check-messages.mjs` |
| Components | `src/components/ui/` |

<!-- @bodyshell:if gallery -->
The Components page and its gallery are in `src/pages/ComponentsPage.tsx` and `src/pages/gallery/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
The Tauri 2 desktop shell is in `src-tauri/`; the page talks to its window through `src/platform/window.ts`.
<!-- @bodyshell:end -->

### Stack

| Part | Version |
| --- | --- |
| SolidJS | 1.9.20 |
| @solidjs/router (hash history) | 1.0.3 |
| Kobalte (`@kobalte/core`) | 0.13.15 |
| Vite, vite-plugin-solid | 8.4.1, 2.11.17 |
| Tailwind CSS, tw-animate-css | 4.3.5, 1.4.0 |
| TypeScript (strict, no unused names) | 7.0.2 |
| Oxlint, Oxfmt | 1.97.0, 0.82.0 |
| Lucide icons (`lucide-solid`, one import per icon) | 1.87.0 |
| class-variance-authority, cn | 0.7.1, 0.5.2 |
| Atkinson Hyperlegible Next and Mono (Fontsource) | 5.3.0 |
| @babel/parser (for `check:messages` only) | 8.1.5 |
<!-- @bodyshell:if gallery -->

The tests of `tests/components` use Playwright (`@playwright/test`) 1.65.2 and axe (`@axe-core/playwright`) 4.14.1.
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->

The desktop shell uses Tauri 2: the `tauri` crate 2, `@tauri-apps/api` 2.13.0 and `@tauri-apps/cli` 2.13.0.
<!-- @bodyshell:end -->

Why SolidJS 1.9 and not 2.0: SolidJS 2.0 came out in November 2026, but its compiler (`babel-preset-solid` 2,
through `vite-plugin-solid` 3) is still a pre-release, and Lucide has no SolidJS 2 package yet. The template stays on
the maintained 1.9 line (`v1-latest`), with the versions of Kobalte (0.13) and of the router (1.0) made for it.

## Theme

`docs/tokens.md` lists every colour with its light and dark values, its role and the texts that must stay readable
on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a change.

The colours are CSS variables in `src/components/ui/theme.css`, under `:root` for light and under `.dark` for dark.
Tailwind exposes them as classes: `bg-background`, `text-muted-foreground`, `border-border`, `bg-primary/85`.

| Variable | Role |
| --- | --- |
| `--background`, `--foreground` | page background, text |
| `--card`, `--popover` | cards, menus and dialogs |
| `--primary`, `--primary-foreground` | accent and the text on it |
| `--secondary`, `--muted`, `--accent` | quiet backgrounds, hover |
| `--muted-foreground` | secondary text |
| `--destructive`, `--warning`, `--success` | states |
| `--border`, `--input`, `--ring` | borders, fields, focus ring |
| `--sidebar`, `--sidebar-accent`, `--sidebar-border` | title bar and sidebar |
| `--chart-1` to `--chart-7` | chart series |
| `--radius` | base radius, 0.625 rem |

A theme replaces these variables on `<html>`. The built-in theme is the one in `src/components/ui/theme.css`; the 31
others are in `src/theme/bundledThemes.ts` (Ayu, Catppuccin, Solarized, GitHub, One, Gruvbox, Rosé Pine, Tokyo Night,
Everforest, Dracula, Nord, Monokai, Kanagawa, Night Owl).

To change the built-in theme, edit together `src/components/ui/theme.css` and `BUILTIN_PALETTES` in
`src/theme/palette.ts` (the same colours in hexadecimal, for the previews).
<!-- @bodyshell:if desktop -->
In the desktop shell, also edit `backgroundColor` in `src-tauri/tauri.conf.json` (the window's background before
the first paint; the page sets it to the theme's own afterwards).
<!-- @bodyshell:end -->

To add a theme, add an entry to `SPECS` in `src/theme/bundledThemes.ts`, or build a whole palette from two colours
with `derivePalette(appearance, background, accent)` from `src/theme/palette.ts`, which keeps text readable on every
surface.

## Settings

The preferences are saved in `localStorage` under the `bodyshell-solid.preferences` key, and the colours of the
chosen themes under `bodyshell-solid.theme`, so that `index.html` applies them before the first paint. Both keys
start with the app's slug (`STORAGE_PREFIX` in `src/app.ts`): two apps made from the template do not share their
settings. The defaults are in `src/preferences.ts` and `src/visualEffects.ts`.

| Setting | Key in the preferences | Values | Default |
| --- | --- | --- | --- |
| Language | `language` | `system`, `en`, `fr` | `system`: the device's language, else English |
| Mode | `mode` | `system`, `light`, `dark` | `system` |
| Light theme, dark theme | `lightTheme`, `darkTheme` | a theme's id, or `null` | `null`: the built-in theme |
| Font | `font` | `atkinson`, `system` | `atkinson` (Atkinson Hyperlegible) |
| Veil | `visualEffects.enabled` | `true`, `false` | `false` |
| Veil: blur, strength, grain, grain size | `visualEffects.blur`, `.opacity`, `.grain`, `.grainScale` | 0–128 px, 0–50%, 0–20%, 0.2–2 | 64 px, 15%, 5%, 0.5 |
| Veil: contrast, brightness, blend | `visualEffects.contrast`, `.brightness`, `.blend` | 50–200%, 50–200%, six blend modes | 100%, 100%, `normal` |
| Veil: colour or image | `visualEffects.source` | a colour, or an image of 1.5 MB at most | the built-in wash, `#7f97a3` |
| Sidebar | `sidebarCollapsed`, `sidebarWidth` | shown or hidden, 200 to 480 px | shown, 256 px |
| Spacing, corners | `interactions.density`, `interactions.corners` | `standard`, `compact`, `roomy`; `theme`, `square`, `round` | `standard`, `theme` (the theme's radii) |
| Motion | `interactions.motion` | `full`, `reduced`, `off` | `full` |
| Surfaces | `interactions.surface` | `auto`, `opaque`, `tinted`, `glass` (frosted glass) | `auto` |

Settings › Restore the defaults puts every setting back to its default, except the language and the sidebar (shown
or hidden, and its width). A change of mode or theme fades in, unless the system asks to reduce motion.

Settings › Appearance also holds the **Interaction settings**: spacing, corners, motion and surfaces for the whole
interface, with a sample panel and a button that resets them alone.
The system's own preferences win without changing what is saved: when it asks to reduce motion, Full motion
becomes Reduced; when it asks for more contrast, forced colours or reduced transparency, or when Frosted glass is
chosen in a browser without `backdrop-filter`, surfaces are opaque. Automatic leaves the theme's surfaces as they
are. `src/interactions.ts` reads these settings and sets `data-density`, `data-corners`, `data-motion` and
`data-surface` on `<html>`, which `src/interactions.css` styles.

Ctrl+K (or ⌘K), or the **Commands · Ctrl+K** button under those settings, opens the command dialog: type to filter,
↑ ↓ to choose, Enter to run, Esc to close; the focus goes back where it was. Its commands are Use dark theme, Use light
theme, Use compact spacing, Reduce motion, Make surfaces opaque, and Reset interaction settings, which is listed only
while the interaction settings are on screen. It does not open over another dialog or menu. The commands are buttons
in `src/Layout.tsx` (`runCommand`).

## Components

Each component is one file in `src/components/ui/`, opened by a comment that says what it is. They are the SolidJS
versions of the React template's components: the same looks (Tailwind classes on the theme tokens), the same names,
the same texts passed through a `labels` property.

- **Core** (always there): `button`, `badge`, `kbd`, `native-select`, `dropdown-menu`
<!-- @bodyshell:if controls -->
- **General** (`controls`): `alert`, `avatar`, `card`, `checkbox`, `collapsible`, `confirm-dialog`, `dialog`,
  `empty-state`, `form-field`, `input`, `label`, `list`, `popover`, `progress`, `radio-group`, `scroll-area`,
  `separator`, `skeleton`, `slider`, `sliding-marker`, `spinner`, `switch`, `table`, `tabs`, `textarea`, `toast`,
  `tooltip`

Every Bodyshell template with a window offers the same base components under the same names. Three of them have
another name here, and answer to the common one too (`npx create-bodyshell show select` finds `native-select`):
`form-field` (the field with its label, hint and error) is `text-field`, `native-select` is `select` and `progress`
is `progress-bar`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->
- **Liquid glass** (`glass`): `glass-stage` (with `GlassConfig`), `glass-swap`, `glass-button`,
  `glass-action-button`, `glass-button-group`, `glass-slide-to-confirm`, `glass-tabs`, `glass-switch`,
  `glass-checkbox`, `glass-slider`, `glass-card`, `glass-badge`, `glass-input`, `glass-dialog`, `glass-select`,
  `glass-dropdown-menu`, `glass-popover`, `glass-menu`, `glass-search`, `glass-accordion`,
  `glass-accordion-tiles`, `glass-toast`, `glass-sweep`; see [Liquid glass components](#liquid-glass-components)
<!-- @bodyshell:end -->

### Kobalte, in place of Base UI

The React template builds its components on Base UI, which has no SolidJS version. Here they are built on
[Kobalte](https://kobalte.dev) (`@kobalte/core`), for four reasons:

1. It covers the primitives the components need: button, dialog, dropdown menu, popover, tooltip, tabs, switch,
   checkbox, radio group, slider, listbox, toast, collapsible, progress, separator, image (the avatar) and text
   field. Only the table is the template's own, since Kobalte has none. Corvu, the other headless library written
   for SolidJS, has no menu, tabs, checkbox or switch.
2. It does what Base UI does for the React template: the WAI-ARIA patterns, the keys (arrows, Home, End, Escape,
   typing a letter in a menu), the focus kept in a dialog and given back to its trigger, the labels and descriptions
   tied to their field.
3. It is unstyled and says each state with a data attribute (`data-expanded`, `data-checked`, `data-selected`,
   `data-highlighted`), so the React template's Tailwind classes carry over with a change of attribute name.
4. It is written for SolidJS's reactivity (no virtual DOM, no adapter, unlike Ark UI's machines shared with React
   and Vue), it is MIT-licensed, and it is what the SolidJS ports of shadcn/ui build on.

The template uses Kobalte 0.13, the line for SolidJS 1.9; Kobalte 2.0 needs SolidJS 2.

How to use them:

- A trigger (dialog, popover, menu, tooltip) is Kobalte's own button; give it a button's look with
  `class={buttonVariants({ variant: "outline" })}`. Where a placement matters, it goes on the root:
  `<Tooltip placement="right">`, `<DropdownMenu placement="top-start">`.
- `Checkbox` and `Switch` take their label as children: `<Switch checked={on()} onChange={setOn}>Sounds</Switch>`.
- `NativeSelect` takes its choices as a list: `options={[{ value: "en", label: "English" }]}` and `onValueChange`.
  So do `RadioGroup` (with `value` and `onChange`) and `List` (whose `value` holds the chosen items, one or several
  with `selectionMode="multiple"`; `onOpen` hears Enter and the double click).
- `Slider` holds one number per thumb, `value={[40]}`, two for a range; `format` writes the value shown and read
  aloud, such as `40%`.
- `Table` takes its `columns` and its `rows`; a column with `sortable` sorts from its header, by `sortValue` when
  the cell shows something else (a size in bytes behind "2.4 MB"). Give it a height, such as `class="max-h-64"`,
  for the rows to scroll under the header.
- `notify({ title, tone: "success" })` shows a notification from anywhere. Place `<Toaster labels={t().ui.toast} />`
  once, in `src/Layout.tsx`, for them to show on every page; the gallery has one of its own.
- `ScrollArea` scrolls with the browser's thin bars (Kobalte has no scroll area); it is reached by the Tab key and
  takes an `aria-label`.
- Texts a screen reader hears come in `labels`: `<DialogContent labels={t().ui.dialog}>`,
  `<Progress labels={t().ui.progress}>`.
- Every component is also an item of Bodyshell's registry for Solid (`registry/solid` in the Bodyshell repository),
  which `npx create-bodyshell add <component> --stack solid` installs into a Vite project on SolidJS made otherwise,
  with `src/components/ui/theme.css`, the tokens they draw with.
<!-- @bodyshell:if gallery -->

The Components page shows every component in the current theme, every text in the language in use; each example is
marked with `@bodyshell-example <component>`, which `npx create-bodyshell check` looks for, and which gives the
component's page in the registry its example: `npx create-bodyshell show <component>` prints it.
Its families are tabs, and the address keeps the one in view (`#/components?family=interface`).
<!-- @bodyshell:if glass -->
The Glass tab (`#/components?family=glass`) is mounted only while it is open: its stages watch what they show and
take pictures of it.
<!-- @bodyshell:end -->
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->

### Liquid glass components

The React template's liquid glass, ported to SolidJS (module `glass`). `glass-stage.tsx` is a stage: its children
are what the glass lies over, and the glass components inside it draw on one canvas over a picture of them, in
WebGL2 (one context for the whole page). The glass bends, magnifies, splits and frosts that picture, and lights
where it is pressed. On the stage: `glass-button.tsx` (two buttons pulled together melt into one),
`glass-action-button.tsx` (its arrow floats apart as a droplet), `glass-button-group.tsx`,
`glass-slide-to-confirm.tsx`, `glass-tabs.tsx`, `glass-switch.tsx`, `glass-checkbox.tsx`, `glass-slider.tsx`,
`glass-card.tsx`, `glass-badge.tsx`, `glass-input.tsx` (its clear button pinches off as a droplet),
`glass-dialog.tsx`, `glass-select.tsx` (its list swells out of the button, held by a neck),
`glass-dropdown-menu.tsx`, `glass-popover.tsx`, `glass-menu.tsx` (with a submenu), `glass-search.tsx` (its layers
bud off as droplets), `glass-accordion.tsx` (pills that grow into cards), `glass-accordion-tiles.tsx`,
`glass-toast.tsx` (the stage leans in and ripples as a toast arrives) and `glass-sweep.tsx` (a wave of colour
turns the stage to its new page); `glass-swap.tsx` changes a label letter by letter. The dialog, the toasts and
the pill accordion cover or stand in the corner of their stage: put them straight in their `GlassStage`. The
popups and the dialog open inside their stage, which clips them. The engine is plain TypeScript in `lib/glass/`,
the React template's own.

```tsx
<GlassStage class="flex h-64 items-center justify-center">
  <div aria-hidden="true" class="absolute inset-0 bg-muted">{/* what the glass lies over */}</div>
  <GlassButton onClick={save}>
    <GlassSwap>{saved() ? t().app.saved : t().app.save}</GlassSwap>
  </GlassButton>
</GlassStage>
```

A stage's lens takes a `preset` (clear, frosted or thick) and a `lens` that sets any of its six settings (bend
at the rim, magnify, colour split, frost, tint, bevel width); `pull={false}` keeps held glass in place.
`GlassConfig`, from `glass-stage.tsx`, gives every stage and label inside it these defaults and the tempo of
label changes; its properties may change, and the glass follows. The gallery's Glass tab opens on a panel of these
settings, as the kit's demo does. Each part of glass is a plain object made when its component mounts and dropped
when it unmounts; effects keep it in step with the component's properties. The controls take `value` or
`checked` when the page holds them and `defaultValue` or `defaultChecked` when they hold it themselves, with
`onValueChange` or `onCheckedChange`. `GlassSwap` takes its label as children: text comes in letter by letter,
anything else (an icon) as one piece, made anew whenever `swapKey` changes. The items of the menus, the search's
layers and the pill accordion's items take their icon as a component (`icon: FolderIcon`), as the list's options
do, since a layer's icon shows in several places at once. The toaster and the sweep hand their handle to `ref`:

```tsx
let toaster!: GlassToasterHandle;
<GlassToaster ref={toaster} label={t().app.news} labels={t().app.toasts} />
<GlassButton onClick={() => toaster.notify({ title: t().app.saved })}>{t().app.save}</GlassButton>
```

The pill accordion, the tiles and the search's droplets keep their rows by place: their parts read them once,
so a change of language changes the words, not the rows.

The picture is the stage's markup and the app's stylesheets painted as an SVG image, with the page's fonts;
images and anything loaded from another address do not show in it. It is taken again when the stage changes
size, when what lies under the glass changes and when the theme changes; a stage with no size (hidden, or in a
closed panel) waits until it has one. The glass is tinted white in a light theme and black in a dark one, and the
accents come from the theme's tokens. Without WebGL2, or where the system's web view will not let a page read
back a picture of itself, the stage sets `data-glass="css"` and the components fall back on CSS blur. The motion
values are those of the liquid-glass kit and Glass HQ's liquid-glass, and the sweep's wave follows Distortion Waves
(see `THIRD_PARTY_NOTICES.md`).
<!-- @bodyshell:end -->

## Translations

The app speaks English and French, with typed dictionaries and no library. Settings › General › Language picks one,
or "System" to follow the device (English when the device speaks neither); the choice is saved with the other
preferences.

- `src/i18n/en.ts` holds every message and is the reference: `src/i18n/fr.ts` is typed after it, so `tsc` reports a
  missing message or one of the wrong kind.
- A message is a string, or a function when it holds a value. In a component, `import { t } from "../i18n/index.ts"`,
  then `t().home.intro` or `t().themes.seeDark(count)`; read inside JSX, it follows a change of language by itself.
- `t().ui` holds what the components say; pass its sections to their `labels` property.
- `npm run check:messages` (`scripts/check-messages.mjs`) fails when a message is missing in French or has no
  English, when the code reads a message that does not exist, when a message is no longer used (the `ui` section
  aside), or when a text is written in the code instead of the messages: between JSX tags, in an attribute people
  read or hear (`aria-label`, `title`, `placeholder`, `alt`, `label`…), or in an object's `label`, `title` or
  `description`. A name no language translates (the app's, a person's, a path) goes in a constant, put in with
  `{…}`.
- To add a language, copy `fr.ts` to, say, `de.ts`, translate it, and add it to `languages` in
  `src/i18n/languages.ts` and to `catalogs` in `src/i18n/index.ts`.
<!-- @bodyshell:if gallery -->
- The gallery's sample content is translated too: its texts are under `gallery` in the messages.
<!-- @bodyshell:end -->

## Adding a page

1. Create the component in `src/pages/`.
2. Declare its route in `src/main.tsx`.
3. Give it a name in every language: `pages.<id>` in `src/i18n/en.ts` and `src/i18n/fr.ts`.
4. Add it to `PAGES` (the sidebar's list) or `FOOTER_PAGES` (the icons at its foot) in `src/navigation.ts`; the title
   bar names it from there.

## Renaming the app

`create-bodyshell` already gave the app its name. To change it later, the name appears in `index.html` (the title
and the two `localStorage` keys of its script), `src/app.ts` (`APP_NAME`, `APP_MARK`, `STORAGE_PREFIX`) and
`package.json`.
<!-- @bodyshell:if desktop -->
For the desktop shell, it also appears in `src-tauri/tauri.conf.json` (`productName`, `identifier`, the window's
title), `src-tauri/Cargo.toml` (the package and its `_lib`) and `src-tauri/src/main.rs`.
<!-- @bodyshell:end -->

The icon is the "B" of `public/favicon.svg`, in the browser's tab: replace it with your own.
<!-- @bodyshell:if desktop -->
The desktop app's icons are in `src-tauri/icons/`; `npm run tauri icon path/to/icon.png` writes them all from one
picture.
<!-- @bodyshell:end -->

<!-- @bodyshell:if desktop -->
## Tauri desktop shell

`src-tauri/` opens the app in a frameless 1280 × 720 window. The template's title bar moves the window
(`data-tauri-drag-region`) and shows its minimize, maximize and close buttons; those buttons do not show in a
browser. The page gives the window its theme's background, so that a resize shows no other colour. What the page may
ask of the window is listed in `src-tauri/capabilities/default.json`.

```bash
npm run tauri:dev      # Vite's server on port 1420, then the window on it
npm run tauri:build    # installers in src-tauri/target/release/bundle/
```

To drop the desktop shell, start the project with `--without desktop`, or delete `src-tauri/`,
`src/platform/window.ts`, the `@tauri-apps/*` packages, the `tauri*` scripts, the window buttons in
`src/TitleBar.tsx` and the call to `tellWindow` in `src/main.tsx`.
<!-- @bodyshell:end -->

## Differences from the React template

- SolidJS 1.9, Kobalte and @solidjs/router in place of React 19, Base UI and TanStack Router.
- A title bar of its own over the sidebar, with the app's mark and name, the page's name and the sidebar's button;
  the React template has no title bar in a browser and draws over Electron's.
- About is a page of its own; Settings has General, Appearance and Shortcuts, and a button that restores the
  defaults.
- Tauri 2 in place of Electron: no Mica or Acrylic window background and no window tint, so the colour picker that
  sets the tint is not ported either.
- 32 components: the React template's core and `controls` components except the colour picker; the popover moved
  from core to `controls`, since nothing in the shell uses it. The table sorts by a column and keeps a chosen row,
  and notifications have a warning look. No AI, provider or file browser module.
- The gallery's sample texts are in English and French, and an automatic check proves that no text is written in
  the code.
<!-- @bodyshell:if glass -->
- The liquid glass (`glass`) runs on the React template's engine, unchanged; the components around it are SolidJS
  ones. The Glass tab's settings are radio groups and sliders, since the template has no segmented control. Item
  icons are components rather than elements, the select's options are text, and `GlassToaster` and `GlassSweep`
  give their handle through `ref` (React's `useImperativeHandle`).
<!-- @bodyshell:end -->

## Third-party licences

The template is under the MIT licence (`LICENSE`). The details and the notices to keep are in
`THIRD_PARTY_NOTICES.md`.

| Part | Licence |
| --- | --- |
| Decurion (origin of the React template, the tokens, themes and veil) | MIT |
| Components taken from shadcn/ui, after the React template | MIT |
| Components written after affectUI (free elements) and beUI | MIT |
| T3 Code (colour maths) | MIT |
| Bundled editor themes | MIT |
| Atkinson Hyperlegible fonts (package, not copied) | SIL OFL 1.1 |
| SolidJS, @solidjs/router, Kobalte, Vite, Tailwind CSS, Oxlint, Oxfmt | MIT |
| Lucide | ISC |
<!-- @bodyshell:if glass -->

The liquid glass ports the liquid-glass kit and Glass HQ's liquid-glass, and its engine keeps the wave of
Distortion Waves; all three are under the MIT licence.
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->

The desktop shell starts from the Tauri 2 project layout; Tauri is under the MIT or Apache-2.0 licence.
<!-- @bodyshell:end -->
