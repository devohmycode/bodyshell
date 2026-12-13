# Bodyshell Angular

Notes for coding agents working on this app. It was started from the `angular` template of Bodyshell by
create-bodyshell. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
npm install                    # once, and again after package.json changes
npm run dev                    # the app at http://127.0.0.1:1420
npx create-bodyshell verify    # after every change: types, templates, build, texts, colour contrast
```
<!-- @bodyshell:if desktop -->

`npm run tauri:dev` opens the app in its desktop shell (Tauri 2; needs Rust).
<!-- @bodyshell:end -->

`verify` runs the checks that `bodyshell.json` lists (`npm run build`, then `npm run check:messages`), then checks
that every text stays readable on what it stands on. A change is done when it passes; `--json` gives its result to a
program. `npm run build` fails on a template's warnings too (an import it does not use, a signal it does not call).
<!-- @bodyshell:if gallery -->

With the gallery, `verify` also runs `npm run test:components`: the 24 base components of the Components page,
driven in Chromium, and an accessibility audit in both themes. A change to a base component or to its sample in the
gallery keeps them passing; `tests/components/gallery.ts` says where each sample is.
<!-- @bodyshell:end -->

## Where things are

- Colour tokens, light under `:root` and dark under `.dark`: `src/components/ui/theme.css`. `docs/tokens.md` lists each one with
  its role, its values and the pairs that must stay readable; `tokens.json` holds the same for tools.
- The other bundled themes: `src/theme/`.
- Every text, in English and French: `src/i18n/en.ts` and `src/i18n/fr.ts`, typed after `en.ts`.
- Pages: `src/pages/`; routes: `src/main.ts`; the sidebar's list: `PAGES` in `src/navigation.ts`.
- Shell: `src/layout.ts`, `src/title-bar.ts`, `src/sidebar.ts`. Settings: `src/settings/`. Preferences:
  `src/preferences.ts`. The app's name and storage prefix: `src/app.ts`. The page's own shell: `src/index.html`.
- Components: `src/components/ui/`, on the Angular CDK (`@angular/cdk`) where a native element is not enough.
<!-- @bodyshell:if glass -->
- Liquid glass: `src/components/ui/glass-*.ts`, each inside an `<app-glass-stage>`, which it finds by injection; the
  WebGL2 engine in `src/components/ui/lib/glass/` ([Liquid glass components](README.md#liquid-glass-components)).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The Components page, which shows every component in use, as examples to copy from:
  `src/pages/components-page.ts`, `src/pages/gallery/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
- The desktop shell: `src-tauri/`, and the window's buttons and colour: `src/platform/window.ts`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Components

- `npx create-bodyshell list --stack angular --components` lists the components, each with what it is;
  `npx create-bodyshell show <component>` adds its files and what it needs.
- A component never holds a text of its own: it takes its texts in a `labels` input, from the language in use
  (`<app-spinner [labels]="t().ui.spinner" />`).
- A component that is one element is a directive on it (`<button appButton>`, `<input appInput>`); what floats
  (menu, popover, dialog) is an `<ng-template>` that its trigger's directive takes. See
  [Components](README.md#components).
- An icon: `import { Plus } from "lucide"`, a field `protected readonly plus = Plus;`, then
  `<svg [appIcon]="plus" class="size-4"></svg>`.
- A component or a module of the template that this project left out comes in with `npx create-bodyshell add
  <name>`, which merges the template's code with `git apply --3way`: commit your work first.

## Rules

1. Every text the interface shows is a message of `src/i18n/en.ts` and `src/i18n/fr.ts`, in both languages. A
   component gives the messages to its template with `protected readonly t = t;` and reads them as
   `{{ t().section.key }}`; never a literal in a template or a component. `npm run check:messages` fails on a text
   written in the code, a message missing in French, an unknown message or one no longer used.
2. Colours come from the tokens, through Tailwind classes such as `bg-background`, `text-muted-foreground` or
   `border-border`; never a written colour. A new text on a background must stay readable: `verify` fails below
   3:1 for the pairs of `docs/tokens.md`.
3. There is no zone.js, and components are checked on push: what a template shows must come from a signal
   (`signal`, `computed`, `input`, `model`). A plain field changed in a callback does not redraw the page.
4. Use Angular as the template does: standalone components, `input()`, `output()` and `model()`, `@if` and `@for`,
   `inject()`, the template inside the component's file. No `NgModule`, no `*ngIf`, no decorators for inputs.
5. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
6. Keep the template's shape: one component per file in `src/components/ui/`, opened by a comment that says what
   it is; one page per file in `src/pages/`; file names in kebab case.
7. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- A component: copy the shape of one in `src/components/ui/`, its texts through `labels`; see
  [Components](README.md#components).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- A language: [Translations](README.md#translations).
- The app's name: [Renaming the app](README.md#renaming-the-app).
<!-- @bodyshell:if desktop -->
- The desktop window: [Tauri desktop shell](README.md#tauri-desktop-shell).
<!-- @bodyshell:end -->
