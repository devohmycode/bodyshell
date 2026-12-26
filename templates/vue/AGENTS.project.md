# Bodyshell UI

Notes for coding agents working on this app. It was started from the `vue` template of Bodyshell by
create-bodyshell. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
npm install                    # once, and again after package.json changes
npm run dev                    # the app at http://127.0.0.1:1420
npm run build                  # type-checks, then builds into dist/
npm run lint                   # Oxlint; a warning fails
npm run format                 # formats the code (Oxfmt); run it before verify
npm run check:messages         # every text key the code reads exists, and every key is read
npx create-bodyshell verify    # after every change: build, lint, messages, colour contrast
```
<!-- @bodyshell:if desktop -->

`npm run tauri:dev` opens the app in its desktop shell (Tauri 2, needs Rust); `npm run tauri:build` builds it.
<!-- @bodyshell:end -->

`verify` runs `npm run build`, `npm run lint` and `npm run check:messages`, as `bodyshell.json` lists them, then checks that every
text stays readable on what it stands on and that the edge of a field can be seen (`docs/tokens.md`, 3:1 at least).
A change is done when it passes; `--json` gives its result to a program.
<!-- @bodyshell:if gallery -->

With the gallery, `verify` also runs `npm run test:components`: the 24 base components of the Components page,
driven in Chromium, and an accessibility audit in both themes. A change to a base component or to its sample in the
gallery keeps them passing; `tests/components/gallery.ts` says where each sample is.
<!-- @bodyshell:end -->

## Where things are

- Colour tokens, as HSL triplets, light under `:root` and dark under `:root.dark`: `src/styles/theme.css`.
  `docs/tokens.md` lists each one with its role, its values, the pairs that must stay readable and the edges that must
  be seen; `tokens.json` holds the same for tools.
- Every text, in English and French: `src/i18n/en.ts` (the reference) and `src/i18n/fr.ts`, which must have the
  same keys; `vue-tsc` reports a missing one.
- Pages and navigation: `src/pages/`, `src/components/HomeView.vue`, `src/router.ts`, `src/layouts/NavRail.vue`.
- Shell: `src/layouts/`. Appearance settings: `src/appearance/` (types, defaults), `src/stores/appearance.ts`.
- Components: `src/components/ui/`, shared styles and helpers in `src/components/ui/shared/`.
<!-- @bodyshell:if gallery -->
- The Components page, which shows every kept component: `src/pages/ComponentsPage.vue`, `src/pages/gallery/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if files -->
- The file browser: `src/pages/FilesPage.vue`, `src/files/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->
- Liquid glass: `src/components/ui/Glass*.vue`, each inside a `GlassStage`; the WebGL2 engine, and the parts the
  components put on their stage, in `src/components/ui/shared/glass/`
  ([Liquid glass components](README.md#liquid-glass-components)).
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
- The desktop shell: `src-tauri/`, `src/platform/window.ts`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Components

- `npx create-bodyshell show <component>` prints a component's page: what it is, its props, events, slots, the
  texts it takes and an example. `npx create-bodyshell list --stack vue --components` lists them.
- A component is one file in `src/components/ui/`, driven by props, with named slots for content. A text a
  component shows (`label`, `emptyText`, `confirmLabel`…) is a prop; left out, it comes from the messages of
  `src/i18n/` in the current language (`const { t } = useI18n()`, then `t('home.localDisk')`).
- A component or a module of the template that this project left out comes in with `npx create-bodyshell add
  <name>`, which merges the template's code with `git apply --3way`: commit your work first.

## Rules

1. Every text the interface shows is a message of `src/i18n/en.ts` and `src/i18n/fr.ts`, in both languages; never
   a literal in a component or a template.
2. Colours come from the tokens, as `hsl(var(--fg))` or `hsl(var(--fg) / 50%)`; never a written colour. A new text
   on a background must stay readable, and the edge of a new field be seen (`--field-line`): `verify` fails below
   3:1 for what `docs/tokens.md` lists.
3. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
4. Keep the template's shape: one component per file in `src/components/ui/`, styled with plain CSS
   (`<style scoped>`), no Tailwind; one page per file in `src/pages/`.
5. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: `npx create-bodyshell new page <name> --title … --title-fr … --icon …` (route, link, texts, `PageId`);
  by hand, [Adding a page](README.md#adding-a-page).
- A component: `npx create-bodyshell new component <name> --title … --title-fr … --description …`, in the shape of
  `src/components/ui/`; see [Components](README.md#components).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- The appearance settings: [Appearance settings](README.md#appearance-settings).
- A language: [Translations](README.md#translations).
- The app's name: [Renaming the app](README.md#renaming-the-app).
<!-- @bodyshell:if files -->
- The file browser: [File browser](README.md#file-browser).
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
- The desktop window: [Tauri desktop shell](README.md#tauri-desktop-shell).
<!-- @bodyshell:end -->
