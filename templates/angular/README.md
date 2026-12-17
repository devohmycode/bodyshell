# Bodyshell Angular

An Angular app with the Bodyshell look: colour tokens in OKLCH, 32 light and dark themes, a blurred veil with grain,
a title bar over a resizable sidebar, settings in English and French, and components built on the Angular CDK.
Started from the `angular` template of [Bodyshell](https://github.com/devohmycode/bodyshell).

## Getting started

```bash
npm install
npm run dev              # http://127.0.0.1:1420
npm run build            # type-checks the code and the templates, then builds into dist/
npm run check:messages   # every text translated and used, none written in the code
```

Node 22.22.3, 24.15 or 26, or newer: what Angular 22 asks for.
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

A build either passes clean or fails: a template's warnings (an import it does not use, a signal it forgets to
call) are errors (`extendedDiagnostics` in `tsconfig.json`), and the size budget of `angular.json` has one level,
an error above 1 MB for the first load.

## Created from a template

`bodyshell.json` records the template, its version, the profile and the modules this project started from. To
start another app from the same template:

```bash
npm create bodyshell@latest my-app -- --stack angular --profile full
```

| Profile | Modules |
| --- | --- |
| `minimal` (default) | `core`, `desktop` |
| `full` | every module, the component gallery included |

| Module | What it brings |
| --- | --- |
| `core` | title bar, sidebar, Home, Settings and About pages, theme tokens and themes, veil, appearance and language settings, English and French, and six components (always there) |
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
| Start: the look and the language follow the preferences, the routes (the address after `#`) | `src/main.ts` |
| The page that holds the app, with the script that sets the look before the first paint | `src/index.html` |
| Shell: title bar, sidebar beside the page (Ctrl+B, its edge sets its width), small-screen sidebar | `src/layout.ts`, `src/title-bar.ts`, `src/sidebar.ts` |
| The pages the sidebar lists and the title bar names | `src/navigation.ts` |
| Pages: Home, Settings, About | `src/pages/` |
| The app's name, its mark, its version and its storage prefix | `src/app.ts` |
| Preferences, kept in `localStorage` | `src/preferences.ts` |
| Theme tokens, light and dark, and what the components' look shares | `src/components/ui/theme.css` |
| Themes: built-in palettes, the 31 bundled themes, colour maths, the theme in use | `src/theme/` |
| Veil: its settings and its style (the layout draws it) | `src/visual-effects.ts`, `src/visual-effects.css` |
| Settings sections | `src/settings/` |
| Translations (English, French) | `src/i18n/` |
| The check of the texts | `scripts/check-messages.mjs` |
| Components | `src/components/ui/` |
| The build: Angular's (`angular.json`, `tsconfig.json`), Tailwind's through PostCSS (`.postcssrc.json`) | the project folder |

<!-- @bodyshell:if gallery -->
The Components page and its gallery are in `src/pages/components-page.ts` and `src/pages/gallery/`. Its families
are tabs, and the address keeps the one in view (`#/components?family=interface`).
<!-- @bodyshell:if glass -->
The Glass tab (`#/components?family=glass`) is on the page only while it is open, since its stages watch what they
show and take pictures of it, and its file is loaded when the tab first opens (`@defer`).
<!-- @bodyshell:end -->
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
The Tauri 2 desktop shell is in `src-tauri/`; the page talks to its window through `src/platform/window.ts`.
<!-- @bodyshell:end -->

### Stack

| Part | Version |
| --- | --- |
| Angular: standalone components, signals, no zone.js | 22.3.2 |
| Angular router (hash location) | 22.3.2 |
| Angular CDK (`@angular/cdk`) | 22.3.2 |
| Angular CLI and its builder (`@angular/build`, esbuild) | 22.3.0 |
| Tailwind CSS (through PostCSS), tw-animate-css | 4.3.5, 1.4.0 |
| TypeScript (strict, strict templates, no unused names) | 6.0.3 |
| Lucide icons (`lucide`, one import per icon) | 1.87.0 |
| class-variance-authority, cn | 0.7.1, 0.5.2 |
| Atkinson Hyperlegible Next and Mono (Fontsource) | 5.3.0 |
| RxJS, which the router and the CDK need | 7.8.2 |
<!-- @bodyshell:if gallery -->

The tests of `tests/components` use Playwright (`@playwright/test`) 1.65.2 and axe (`@axe-core/playwright`) 4.14.1.
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->

The desktop shell uses Tauri 2: the `tauri` crate 2, `@tauri-apps/api` 2.13.0 and `@tauri-apps/cli` 2.13.0.
<!-- @bodyshell:end -->

Why TypeScript 6.0 and not 7.0: Angular 22.3 asks for TypeScript 6.0 (`>=6.0 <6.1`). `@angular/forms` is installed
because the CDK asks for it; the template has no form of Angular's own.

How Angular is used:

- Every component is standalone and checked on push, which Angular 22 does by default, and there is no zone.js:
  what a template shows comes from signals, and changes when they do.
- What the whole app shares (the preferences, the language, the messages) is a signal of a module, read where it is
  needed: `preferences()`, `t()`. No service wraps them.
- A template is written in its component's file (`template`), so that a component is one file.
- Every page but Home is loaded when it is first opened (`loadComponent` in `src/main.ts`).

## Theme

`docs/tokens.md` lists every colour with its light and dark values, its role and the texts that must stay readable
on it; `tokens.json` holds the same for tools, and `npx create-bodyshell verify` checks those pairs after a change.

The colours are CSS variables in `src/components/ui/theme.css`, under `:root` for light and under `.dark` for dark,
which `src/styles.css` imports after Tailwind. Tailwind exposes them as classes: `bg-background`, `text-muted-foreground`, `border-border`, `bg-primary/85`.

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

A theme replaces these variables on `<html>`. The built-in theme is the one in `src/components/ui/theme.css`; the 31 others are
in `src/theme/bundled-themes.ts` (Ayu, Catppuccin, Solarized, GitHub, One, Gruvbox, Rosé Pine, Tokyo Night,
Everforest, Dracula, Nord, Monokai, Kanagawa, Night Owl).

To change the built-in theme, edit together `src/components/ui/theme.css` and `BUILTIN_PALETTES` in `src/theme/palette.ts` (the
same colours in hexadecimal, for the previews).
<!-- @bodyshell:if desktop -->
In the desktop shell, also edit `backgroundColor` in `src-tauri/tauri.conf.json` (the window's background before
the first paint; the page sets it to the theme's own afterwards).
<!-- @bodyshell:end -->

To add a theme, add an entry to `SPECS` in `src/theme/bundled-themes.ts`, or build a whole palette from two colours
with `derivePalette(appearance, background, accent)` from `src/theme/palette.ts`, which keeps text readable on every
surface.

Tailwind looks for class names in `src/` alone (`source(".")` in `src/styles.css`): a class written elsewhere, in a
file of `public/` for instance, gets no style.

## Settings

The preferences are saved in `localStorage` under the `bodyshell-angular.preferences` key, and the colours of the
chosen themes under `bodyshell-angular.theme`, so that `src/index.html` applies them before the first paint. Both
keys start with the app's slug (`STORAGE_PREFIX` in `src/app.ts`): two apps made from the template do not share
their settings. The defaults are in `src/preferences.ts` and `src/visual-effects.ts`.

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
in `src/layout.ts` (`runCommand`).

## Components

Each component is one file in `src/components/ui/`, opened by a comment that says what it is. They are the Angular
versions of the Solid template's components: the same looks (Tailwind classes on the theme tokens), the same names,
the same texts passed through a `labels` input.

- **Core** (always there): `button`, `badge`, `icon`, `kbd`, `native-select`, `dropdown-menu`
<!-- @bodyshell:if controls -->
- **General** (`controls`): `alert`, `avatar`, `card`, `checkbox`, `collapsible`, `confirm-dialog`, `dialog`,
  `empty-state`, `form-field`, `input`, `label`, `list`, `popover`, `progress`, `radio-group`, `scroll-area`,
  `separator`, `skeleton`, `slider`, `sliding-marker`, `spinner`, `switch`, `table`, `tabs`, `textarea`, `toast`,
  `tooltip`
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->
- **Liquid glass** (`glass`): `glass-stage` (with `GlassConfig`), `glass-swap`, `glass-button`,
  `glass-action-button`, `glass-button-group`, `glass-slide-to-confirm`, `glass-tabs`, `glass-switch`,
  `glass-checkbox`, `glass-slider`, `glass-card`, `glass-badge`, `glass-input`, `glass-dialog`, `glass-select`,
  `glass-dropdown-menu`, `glass-popover`, `glass-menu`, `glass-search`, `glass-accordion`,
  `glass-accordion-tiles`, `glass-toast`, `glass-sweep`; see [Liquid glass components](#liquid-glass-components)
<!-- @bodyshell:end -->
<!-- @bodyshell:if controls -->

Together they hold the 24 base components every windowed Bodyshell template offers under the same names. Three of
them keep the name they had and answer to the common one too: `form-field` (the field with its label, hint and error)
to `text-field`, `native-select` to `select`, `progress` to `progress-bar` (`npx create-bodyshell show text-field`
finds `form-field`).
<!-- @bodyshell:end -->

`npx create-bodyshell add <component>` brings a component this project lacks, with the components it needs, its
rules in `src/components/ui/theme.css` (each component's in a block of its own, after the line that opens them) and
its texts in a group of `ui` in both catalogues. The same components install into an Angular app not made from this
template, from Bodyshell's registry: see "Installing an angular component" in the registry's README.

### The Angular CDK, in place of Kobalte

The Solid template builds its components on Kobalte, which is written for SolidJS. Here, what a native element
cannot do alone is built on the [Angular CDK](https://material.angular.dev/cdk/categories) (`@angular/cdk`), for
four reasons:

1. It is the Angular team's own set of accessible building blocks without a style, released with Angular under the
   same version number, and what Angular Material itself is built on.
2. It does what Kobalte does for the Solid template: the WAI-ARIA patterns and their keys (arrows, Home, End,
   Escape, typing a letter in a menu), the focus kept in a dialog and given back to its trigger, floating parts
   placed beside their trigger and flipped where they would not fit.
3. It comes in parts, each imported alone, and the components use five of them:

   | Part | What is built on it |
   | --- | --- |
   | `@angular/cdk/menu` | the dropdown menu: its trigger, its items, check and radio items, groups |
   | `@angular/cdk/dialog` | the dialog and the confirm dialog: the focus trap, Escape, the dimmed page |
   | `@angular/cdk/overlay` (with `portal`) | the popover and the tooltip, placed beside their trigger; the notifications, in a corner over the page |
   | `@angular/cdk/listbox` | lists where options are chosen: the list, the theme cards of the settings, the gallery's segmented choice |
   | `@angular/cdk/a11y` | the popover's focus trap, the arrow keys of the tabs and of the table's rows (`FocusKeyManager`), the tooltip's keyboard focus (`FocusMonitor`), the notifications read out (`LiveAnnouncer`) |

4. It says each state with an ARIA attribute (`aria-expanded`, `aria-checked`, `aria-selected`, `aria-disabled`),
   so the Solid template's Tailwind classes carry over with a change of attribute name.

Angular Aria (`@angular/aria`), the Angular team's newer directives, has menus, tabs and listboxes but no dialog,
popover nor tooltip, and it needs the CDK anyway: the CDK alone covers everything, so the template depends on one
package. Where a native element is enough, nothing is added to it: the button, the fields, the checkbox and the
switch (a native checkbox under the drawn box), the radio group (native radio buttons under the drawn circles, which
the arrow keys move between), the slider (a native range input, whose keys the browser handles), the table (a native
`<table>`, its header sticky), the collapsible block (a button and `aria-expanded`).

How to use them:

- A component that is one element is a directive on that element: `<button appButton variant="outline">`,
  `<span appBadge>`, `<input appInput>`, `<div appCard>`, `<h3 appCardTitle>`. One that has parts of its own is an
  element: `<app-checkbox>`, `<app-switch>`, `<app-native-select>`, `<app-progress>`, `<app-text-field>`.
- `class` on a component adds to its look, and wins where two classes disagree: `<button appButton class="w-fit">`.
- What floats is written in an `<ng-template>`, and its trigger is the button itself with a directive that takes
  the template: `[appDropdownMenuTrigger]="menu"`, `[appPopoverTrigger]="share"`, `[appTooltip]="hint"` (or a text).
  Where a placement matters, it goes on the trigger: `placement="top-start"`. A dialog's template carries
  `appDialog`: `<ng-template appDialog #rename="appDialog">`, opened by `[appDialogTrigger]="rename"` or by
  `[(open)]`.
- A value that changes is a two-way input: `[(checked)]` on a checkbox or a switch, `[(value)]` on a select, a text
  field or tabs, `[(open)]` on a dialog or a collapsible block; or one way with its event, `[checked]` and
  `(checkedChange)`.
- `Checkbox` and `Switch` take their label as content: `<app-switch [(checked)]="sounds">Sounds</app-switch>`.
- `NativeSelect` takes its choices as a list: `[options]="[{ value: 'en', label: 'English' }]"`.
- An icon is its data from `lucide`, kept in a field of the component and drawn by `icon`:
  `protected readonly plus = Plus;`, then `<svg [appIcon]="plus" class="size-4"></svg>`.
- `ScrollArea` scrolls with the browser's thin bars; it is reached by the Tab key and takes an `aria-label`.
- Texts a screen reader hears come in `labels`: `<app-dialog-content [labels]="t().ui.dialog">`,
  `<app-progress [labels]="t().ui.progress">`.
- A badge takes a `variant`: `default` (the accent), `secondary` (neutral), `outline`, `ghost`, and the states
  `success`, `warning` and `destructive`, tinted with their colour.
<!-- @bodyshell:if controls -->
- An alert takes a `variant` too: `default` for information, `success`, `warning` and `destructive`. Its icon is its
  first child, `<svg [appIcon]="…">`, before `appAlertTitle` and `appAlertDescription`; a button with
  `appAlertAction` stands in its corner. A warning or an error interrupts a screen reader (`role="alert"`), the
  others wait their turn (`role="status"`).
- A textarea grows with its text up to about nine lines (`max-h-48`), then scrolls; another `max-h-*` in its `class`
  moves the limit.
- A radio group holds its choices: `<div appRadioGroup [(value)]="plan" [aria-label]="…">`, then
  `<app-radio value="team" [description]="…">Team</app-radio>`. A slider takes its name as content and how to write
  its value: `<app-slider [(value)]="volume" [step]="5" [format]="percent">Volume</app-slider>`.
- A list holds its items: `<div appList [(value)]="chosen" (open)="show($event)">` and
  `<div [appListItem]="file.id">`; `multiple` lets several be chosen. Alone, the choice follows the arrow keys; Enter
  or a double click sends `open`, Space or a click chooses.
- A table is a native one inside `<app-table [(sort)]="sort" [(selected)]="row">`: `<th appTableHead="size">` sorts
  by its column, `<tr [appTableRow]="file.id">` is a row to choose, `<td appTableCell>` a cell. The page sorts its
  rows, with `sortRows(rows, sort(), valueOf)` for instance.
- Notifications need one `<app-toaster [labels]="t().ui.toast" />` in the page, best in `src/layout.ts` so that every
  page has it; then `toast({ title, description, variant: "success", action: { label, run } })` from anywhere.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->

The Components page shows every component in use, in the current theme, every text in the language in use: its
files are the examples to copy from.
<!-- @bodyshell:end -->
<!-- @bodyshell:if controls -->

The behaviour the base components promise was checked by hand in the gallery,
with the keyboard and the pointer, in Chromium: the list (arrow keys, Home, End, typing, a disabled item skipped,
Enter and a double click to open, Space and Shift in a list of several), the table (sticky header, sorting from a
header by click or Enter, a row chosen by click or the arrow keys, Home and End, the focused row kept below the
header), the radio group (arrow keys, a disabled choice skipped, one Tab stop), the slider (arrow keys, Page Up and
Page Down, Home and End, the value shown and heard) and the notifications (gone after five seconds, held while the
pointer or the focus is on them, the action from the keyboard and the focus given back, read out politely, an error
at once, the focus never taken), the textarea (reached by Tab or a click on its label, grows with its lines up to
its limit, then scrolls with the caret kept in sight, shrinks back when lines go), the disabled text field (skipped
by Tab, its label dimmed, not focused by a click on its label), and the alerts and badges in each of
their looks, in both themes, with the contrast of every text measured at 4.5:1 or more. With the gallery,
`npm run test:components` now checks it in Chromium.
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->

### Liquid glass components

The React template's liquid glass, ported to Angular (module `glass`). `glass-stage.ts` is a stage: its content is
what the glass lies over, and the glass components inside it draw on one canvas over a picture of it, in WebGL2
(one context for the whole page). The glass bends, magnifies, splits and frosts that picture, and lights where it
is pressed. On the stage: `glass-button.ts` (two buttons pulled together melt into one), `glass-action-button.ts`
(its arrow floats apart as a droplet), `glass-button-group.ts`, `glass-slide-to-confirm.ts`, `glass-tabs.ts`,
`glass-switch.ts`, `glass-checkbox.ts`, `glass-slider.ts`, `glass-card.ts`, `glass-badge.ts`, `glass-input.ts` (its
clear button pinches off as a droplet), `glass-dialog.ts`, `glass-select.ts` (its list swells out of the button,
held by a neck), `glass-dropdown-menu.ts`, `glass-popover.ts`, `glass-menu.ts` (with a submenu), `glass-search.ts`
(its layers bud off as droplets), `glass-accordion.ts` (pills that grow into cards), `glass-accordion-tiles.ts`,
`glass-toast.ts` (the stage leans in and ripples as a toast arrives) and `glass-sweep.ts` (a wave of colour turns
the stage to its new page); `glass-swap.ts` changes a label letter by letter. The dialog, the toasts and the pill
accordion cover or stand in the corner of their stage: put them straight in their `<app-glass-stage>`. The popups
and the dialog open inside their stage, which clips them. The engine is plain TypeScript in `lib/glass/`, the
React template's own.

```html
<app-glass-stage class="flex h-64 items-center justify-center">
  <div aria-hidden="true" class="absolute inset-0 bg-muted"><!-- what the glass lies over --></div>
  <button appGlassButton (click)="save()">
    <app-glass-swap [text]="saved() ? t().app.saved : t().app.save" />
  </button>
</app-glass-stage>
```

A glass component finds its stage by injection: it stands inside an `<app-glass-stage>`, in the same template or in
a component placed there. A stage's lens takes a `preset` (clear, frosted or thick) and a `lens` that sets any of
its six settings (bend at the rim, magnify, colour split, frost, tint, bevel width); `[pull]="false"` keeps held
glass in place. `GlassConfig`, from `glass-stage.ts`, gives every stage and label inside it these defaults and the
tempo of label changes: `<ng-container appGlassConfig [lens]="lens()" tempo="quick">`; its inputs may change, and
the glass follows. The gallery's Glass tab opens on a panel of these settings, as the kit's demo does.

- Each part of glass is a plain object made once its component is first rendered (`afterNextRender`) and dropped
  when the component is destroyed; effects keep it in step with the component's inputs. The engine's frame loop and
  its pointer listeners run outside Angular's change detection; a part that changes a value sets a signal, and only
  that redraws the template.
- The controls take `[(checked)]` or `[(value)]`. Left unbound, they hold their state themselves, starting from
  `[checked]="true"` or `[value]="60"` when given.
- `app-glass-swap` takes text through `text`, which comes in letter by letter, and anything else (an icon) as
  content, with a `swapKey` that changes with it.
- The action button and the slide to confirm take their action as an input, a function that returns a promise:
  `[action]="deploy"`. They stay pending until it settles.
- The slider takes an icon before its track and one after it as content marked `start` and `end`:
  `<svg start [appIcon]="moon"></svg>`.
- A toolbar is `<app-glass-button-group [label]="…">` around `<div appGlassButtonGroupBody material="clear">`
  bodies, around `<button appGlassButtonGroupItem [label]="…" reveal>` items whose icon is their content.
- The input is `<app-glass-input name="email" type="email" required [label]="…" [clearLabel]="…" [(value)]="…">`,
  its icon as content; its `input` events reach the element around it, and a form finds its field by `name`.
- The dialog and the popover take what their button shows as content marked `trigger`
  (`<app-glass-swap trigger [text]="…" />`), and their own content as the rest; the dialog opens with `[(open)]`.
  A button marked `data-glass-close` inside them lets in the light of a choice where it is pressed.
- The select takes `[options]`, the dropdown menu and the menu `[items]`, the search `[layers]`: plain objects whose
  icons are Lucide's (`icon: Folder`), since a layer's icon shows in several places at once. The menu's round
  button takes its icon as content; the search reports a result opened through `(run)`.
- The pill accordion is `<app-glass-accordion [label]="…" [labels]="…">` around `<li appGlassAccordionItem
  value="…" [label]="…">` items, each item's card as its content and its icon as content marked `icon`; the tiles
  are `<app-glass-accordion-tiles>` around `<div appGlassAccordionTile value="…" [title]="…">` tiles. Both take
  `[(value)]`, the open one's value or `null`. Their parts read their items once, so a change of language changes
  the words, not the rows; the same goes for the search's droplets.
- The toaster and the sweep are reached through a template reference: `<app-glass-toaster #toaster …>`, then
  `toaster.notify({ title: … })`; `<app-glass-sweep #sweep …>`, then `sweep.turn({ from: "top", change })`. The
  sweep takes its work as `[action]`, tells `(turn)` when the stage is to show its new page, and `(settled)` once
  the wave has crossed; it renders that page at once (`ApplicationRef.tick()`) to take its picture.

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
preferences, and the texts change at once, without a reload. This is not Angular's own translation
(`@angular/localize`), which builds one app per language and changes language by loading another.

- `src/i18n/en.ts` holds every message and is the reference: `src/i18n/fr.ts` is typed after it, so the build
  reports a missing message or one of the wrong kind.
- A message is a string, or a function when it holds a value. `t` is a signal that gives the messages of the
  language in use. A component gives it to its template with a field, `protected readonly t = t;` (after
  `import { t } from "../i18n/index"`), and the template reads `{{ t().home.intro }}` or
  `{{ t().themes.seeDark(count) }}`; in the code, `t().home.intro` inside a `computed` follows the language too.
- `t().ui` holds what the components say; pass its sections to their `labels` input.
- `npm run check:messages` (`scripts/check-messages.mjs`) fails when a message is missing in French or has no
  English, when the code or a template reads a message that does not exist, when a message is no longer used (the
  `ui` section aside), or when a text is written in the code instead of the messages: in a template between tags
  or in `{{ "…" }}`, in an attribute people read or hear (`aria-label`, `title`, `placeholder`, `alt`, `label`…),
  bound or not, in a component's `host`, or in an object's `label`, `title`, `description`, `placeholder`, `text`
  or `hint` (any text with a letter there, a generated id included). A name no language translates (the app's, a
  person's, a path) goes in a constant, given to the template as a field: `{{ name }}`.
- To add a language, copy `fr.ts` to, say, `de.ts`, translate it, and add it to `languages` in
  `src/i18n/languages.ts` and to `catalogs` in `src/i18n/index.ts`.
<!-- @bodyshell:if gallery -->
- The gallery's sample content is translated too: its texts are under `gallery` in the messages.
<!-- @bodyshell:end -->

## Adding a page

1. Create the component in `src/pages/`, with `host: { class: "block h-full overflow-y-auto" }` so that the page
   scrolls by itself. `npx ng generate component pages/reports-page` writes `src/pages/reports-page.ts` in the
   template's shape: one file, its template inside, no test file (`schematics` in `angular.json`).
2. Declare its route in `src/main.ts`.
3. Give it a name in every language: `pages.<id>` in `src/i18n/en.ts` and `src/i18n/fr.ts`.
4. Add it to `PAGES` (the sidebar's list) or `FOOTER_PAGES` (the icons at its foot) in `src/navigation.ts`; the title
   bar names it from there.

## Renaming the app

`create-bodyshell` already gave the app its name. To change it later, the name appears in `src/index.html` (the
title and the two `localStorage` keys of its script), `src/app.ts` (`APP_NAME`, `APP_MARK`, `STORAGE_PREFIX`),
`package.json` and `angular.json` (the project and its two build targets).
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
npm run tauri:dev      # Angular's server on port 1420, then the window on it
npm run tauri:build    # installers in src-tauri/target/release/bundle/
```

The shell loads `http://127.0.0.1:1420` while developing: the address and the port are those of `serve` in
`angular.json`.

To drop the desktop shell, start the project with `--without desktop`, or delete `src-tauri/`,
`src/platform/window.ts`, the `@tauri-apps/*` packages, the `tauri*` scripts, the window buttons in
`src/title-bar.ts` and the call to `tellWindow` in `src/main.ts`.
<!-- @bodyshell:end -->

## Differences from the Solid template

- Angular 22, the Angular CDK and the Angular router in place of SolidJS, Kobalte and @solidjs/router; Angular's
  CLI in place of Vite, with Tailwind CSS through PostCSS; TypeScript 6.0, which Angular asks for.
- Files are named in kebab case, as Angular names them (`title-bar.ts`, `home-page.ts`), the page's shell is
  `src/index.html` and the stylesheet `src/styles.css`.
- A component is a directive on a native element, or an element with parts; what floats is written in an
  `<ng-template>` that its trigger takes. There is no `<DropdownMenu>`, `<Popover>` or `<Tooltip>` around a
  trigger and its content.
- 33 components: the Solid template's 32 and `icon`. Lucide's Angular package (`@lucide/angular`) makes each icon a
  component with its own copy of the icon's template: about 7 kB per icon in the built page, and a module of 60 MB
  on the development server. The template takes the icons' data from `lucide` and draws them with one directive.
- In a menu, choosing an item closes the menu, check boxes and radio choices included (the CDK's way); Kobalte
  keeps the menu open for those.
- Menus, popovers, tooltips and dialogs fade and grow in; they close at once.
- The theme cards of the settings and the gallery's segmented choice are lists of options on the CDK's listbox:
  one stop for the Tab key, the arrow keys move, Space, Enter or a click chooses.
- A button that waits (the gallery's task, the confirm dialog's action while it runs) keeps the focus: it says so
  with `aria-disabled` and ignores presses. The Solid template sets `disabled`, which drops the focus to the page
  (out of the dialog, for the confirm dialog).
- A collapsible block animates the row of a grid, with no measured height.
- Every page but Home is loaded when it is first opened.
- `check:messages` reads Angular's templates and `host` bindings as well as the code.
<!-- @bodyshell:if glass -->
- The liquid glass (`glass`) runs on the React template's engine with one change: a click after a glass button was
  carried away is stopped as it comes down (in the capture phase), since Angular binds a template's click listeners
  on the element before the engine's. Around the engine, the components are Angular ones: the stage is given to the
  glass inside it by injection, `GlassConfig` is a directive, `GlassSwap` takes its text as an input, the action
  button, the slide and the sweep take their action as an input, the accordions' items and tiles are elements of
  their own, the toaster and the sweep are reached through a template reference, and the `class` of the action
  button and of the sweep goes on the element around their button (the dialog's on its pane, the toaster's on its
  region, as in React). The Glass tab's settings are radio groups and sliders, since the template has no segmented
  control component.
<!-- @bodyshell:end -->

## Third-party licences

The template is under the MIT licence (`LICENSE`). The details and the notices to keep are in
`THIRD_PARTY_NOTICES.md`.

| Part | Licence |
| --- | --- |
| Decurion (origin of the React template, the tokens, themes and veil) | MIT |
| Components taken from shadcn/ui, after the React and Solid templates | MIT |
| Components written after affectUI (free elements) and beUI | MIT |
| T3 Code (colour maths) | MIT |
| Bundled editor themes | MIT |
| Atkinson Hyperlegible fonts (package, not copied) | SIL OFL 1.1 |
| Angular, the Angular CDK, Tailwind CSS | MIT |
| Lucide | ISC |
<!-- @bodyshell:if glass -->

The liquid glass ports the liquid-glass kit and Glass HQ's liquid-glass, and its engine keeps the wave of
Distortion Waves; all three are under the MIT licence.
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->

The desktop shell starts from the Tauri 2 project layout; Tauri is under the MIT or Apache-2.0 licence.
<!-- @bodyshell:end -->
