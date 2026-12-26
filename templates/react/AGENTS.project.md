# Bodyshell React

Notes for coding agents working on this app. It was started from the `react` template of Bodyshell by
create-bodyshell. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
npm install                    # once, and again after package.json changes
npm run dev                    # the app at http://127.0.0.1:5173
npm run format                 # formats the code (Oxfmt); run it before verify
npx create-bodyshell verify    # after every change: types, build, lint, colour contrast
```
<!-- @bodyshell:if desktop -->

`npm run electron:dev` opens the app in its desktop shell (Electron).
<!-- @bodyshell:end -->

`verify` runs the checks that `bodyshell.json` lists, then checks that every text stays readable on what it stands
on and that the edge of a field can be seen (`docs/tokens.md`, 3:1 at least). A change is done when it passes;
`--json` gives its result to a program.
<!-- @bodyshell:if gallery -->

With the gallery, `verify` also runs `npm run test:components`: the 24 base components of the Components page,
driven in Chromium, and an accessibility audit in both themes. A change to a base component or to its sample in the
gallery keeps them passing; `tests/components/gallery.ts` says where each sample is.
<!-- @bodyshell:end -->

## Where things are

- Colour tokens, light under `:root` and dark under `.dark`: `src/index.css`. `docs/tokens.md` lists each one with
  its role, its values, the pairs that must stay readable and the edges that must be seen; `tokens.json` holds the
  same for tools.
- The other bundled themes: `src/theme/`.
- Every text, in English and French: `src/i18n/en.ts` and `src/i18n/fr.ts`, typed after `en.ts`.
- Pages, routes and navigation: `src/pages/`, `src/router.ts`, `PAGES` in `src/Sidebar.tsx`.
- Shell: `src/Layout.tsx`, `src/Sidebar.tsx`. Settings: `src/settings/`. Preferences: `src/preferences.ts`.
- Components: `src/components/ui/`.
<!-- @bodyshell:if gallery -->
- The Components page, which shows every component: `src/pages/ComponentsPage.tsx`, `src/pages/gallery/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if files -->
- The file browser: `src/pages/FilesPage.tsx`, `src/files/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if glass -->
- Liquid glass: `src/components/ui/glass-*.tsx`, each inside a `GlassStage`; the WebGL2 engine in
  `src/components/ui/lib/glass/` ([Liquid glass components](README.md#liquid-glass-components)).
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
- The desktop shell: `electron/`, `scripts/electron-dev.mjs`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Components

- `npx create-bodyshell show <component>` prints a component's page: what it is, its props, the texts it takes and
  an example. `npx create-bodyshell list --stack react --components` lists them.
- A component never holds a text of its own: it takes its texts in a `labels` property, from the language in use
  (`const { t } = useI18n()`, then `<Spinner labels={t.ui.spinner} />`).
- A component or a module of the template that this project left out comes in with `npx create-bodyshell add
  <name>`, which merges the template's code with `git apply --3way`: commit your work first.

## Rules

1. Every text the interface shows is a message of `src/i18n/en.ts` and `src/i18n/fr.ts`, in both languages; never
   a literal in a component.
2. Colours come from the tokens, through Tailwind classes such as `bg-background`, `text-muted-foreground` or
   `border-border`; never a written colour. A new text on a background must stay readable, and the edge of a
   new field be seen (`border-input`): `verify` fails below 3:1 for what `docs/tokens.md` lists.
3. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
4. Keep the template's shape: one component per file in `src/components/ui/`, opened by a comment that says what
   it is; one page per file in `src/pages/`.
5. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: `npx create-bodyshell new page <name> --title … --title-fr … --icon …` (route, link, texts); by hand,
  [Adding a page](README.md#adding-a-page).
- A component: `npx create-bodyshell new component <name> --title … --title-fr … --description …`, in the shape of
  `src/components/ui/`, its texts through `labels`; see [Components](README.md#components).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- A language: [Translations](README.md#translations).
- The app's name: [Renaming the app](README.md#renaming-the-app).
<!-- @bodyshell:if files -->
- The file browser: [File browser](README.md#file-browser).
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
- The desktop window: [Electron desktop shell](README.md#electron-desktop-shell).
<!-- @bodyshell:end -->
