# Bodyshell UI

Notes for coding agents working on this app. It was started from the `svelte` template of Bodyshell by
create-bodyshell. [README.md](README.md) says everything at length; this file is the short version.

## Commands

```bash
npm install                    # once, and again after package.json changes
npm run dev                    # the app at http://127.0.0.1:1420
npm run build                  # type-checks (warnings fail too), then builds into dist/
npm run lint                   # Oxlint; a warning fails
npm run format                 # formats the code (Oxfmt); run it before verify
npm run check:messages         # every text key the code reads exists, and every key is read
npx create-bodyshell verify    # after every change: build, lint, messages, colour contrast
```
<!-- @bodyshell:if desktop -->

`npm run tauri:dev` opens the app in its desktop shell (Tauri 2, needs Rust); `npm run tauri:build` builds it.
<!-- @bodyshell:end -->

`verify` runs `npm run build`, `npm run lint` and `npm run check:messages`, as `bodyshell.json` lists them, then checks that every
text stays readable on what it stands on. A change is done when it passes; `--json` gives its result to a program.

## Where things are

- Colour tokens, as HSL triplets, light under `:root` and dark under `:root.dark`: `src/styles/theme.css`. The
  accent's hue and saturation come from the settings (`--accent-h`, `--accent-s`). `docs/tokens.md` lists each token
  with its role, its values and the pairs that must stay readable; `tokens.json` holds the same for tools.
- Every text, in English and French: `src/i18n/en.ts` (the reference) and `src/i18n/fr.ts`, which must have the
  same keys; `npm run check` reports a missing one, and a key that does not exist does not compile.
- Pages and navigation: `src/pages/`, `src/router.svelte.ts`, `src/layouts/NavRail.svelte`.
- Shell: `src/layouts/`. Appearance settings: `src/appearance/` (types, defaults, lists),
  `src/stores/appearance.svelte.ts`.
- Components: `src/components/ui/`, shared styles in `src/components/ui/shared/`.
<!-- @bodyshell:if glass -->
- Liquid glass: `src/components/ui/Glass*.svelte`, each inside a `GlassStage`; the WebGL2 engine, and the parts
  the components put on their stage, in `src/components/ui/shared/glass/`
  ([Liquid glass components](README.md#liquid-glass-components)).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The Components page, which shows every kept component: `src/pages/ComponentsPage.svelte`, `src/pages/gallery/`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if desktop -->
- The desktop shell: `src-tauri/`, `src/platform/window.ts`.
<!-- @bodyshell:end -->
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Components

- `npx create-bodyshell list --stack svelte --components` lists them.
- A component is one file in `src/components/ui/`, driven by props: a value it changes is a bindable prop
  (`bind:value`, `bind:checked`, `bind:open`) with an `onchange` callback, and content comes in snippets. A text a
  component shows (`label`…) is a prop; left out, it comes from the messages of `src/i18n/` in the current language
  (`import { t } from '@/i18n/index.svelte'`, then `t('home.sample')`).
- A component or a module of the template that this project left out comes in with `npx create-bodyshell add
  <name>`, which merges the template's code with `git apply --3way`: commit your work first.

## Rules

1. Every text the interface shows is a message of `src/i18n/en.ts` and `src/i18n/fr.ts`, in both languages; never
   a literal in a component.
2. Colours come from the tokens, as `hsl(var(--fg))` or `hsl(var(--fg) / 50%)`; never a written colour. A new text
   on a background must stay readable: `verify` fails below 3:1 for the pairs of `docs/tokens.md`. Written colours
   are kept only where no theme should change them:
   - `src/appearance/catalog.ts`: the accents and tints the appearance settings offer, and the built-in backgrounds
     they draw, are choices for the user, not theme colours;
   - shadows and the dialog's backdrop, a dark colour with some transparency (as `--shadow` is);
   - the app's mark (its gradient in `WindowBar.svelte` and `theme.css`), and the red of the close button under the
     pointer, which keep their colours in every theme.
3. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
4. Keep the template's shape: Svelte 5 runes, one component per file in `src/components/ui/`, styled with plain CSS
   in the component (`:global(…)` for what a portal draws), no Tailwind; one page per file in `src/pages/`.
5. Run `npx create-bodyshell verify` before saying a change is done.

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- A component: copy the shape of one in `src/components/ui/`; see [Components](README.md#components).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- The appearance settings: [Appearance settings](README.md#appearance-settings).
- A language: [Translations](README.md#translations).
- The app's name: [Renaming the app](README.md#renaming-the-app).
<!-- @bodyshell:if desktop -->
- The desktop window: [Tauri desktop shell](README.md#tauri-desktop-shell).
<!-- @bodyshell:end -->
