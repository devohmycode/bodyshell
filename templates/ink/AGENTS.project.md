# Bodyshell

Notes for coding agents working on this app. It was started from the `ink` template of create-bodyshell: a terminal
app on Ink 8, React 19 and TypeScript. [README.md](README.md) says everything at length; this file is the short
version.

## Commands

```bash
npm install                    # once, and again after package.json changes
npm run dev                    # builds, then runs the app in this terminal
npm test                       # compiles src/ and test/, runs the rendering tests (node --test)
npx create-bodyshell verify    # after every change: build, tests, colour contrast
```

`verify` runs `npm run build` and `npm test`, as `bodyshell.json` lists them, then checks that every text stays
readable on what it stands on. A change is done when it passes; `--json` gives its result to a program.

The app needs a real terminal; do not try to drive it by hand. Check the interface through the rendering tests:
`renderApp()` in `test/helpers.tsx` draws the whole app at a size (80 × 24 by default) and `press()` sends keys.
<!-- @bodyshell:if agents -->
For the Agent page, wrap the app in `<AgentOptions.Provider value={{ clock }}>` with a `ManualClock`
(`src/agent/clock.ts`) and move the demo on with `clock.advance(ms)`, as `test/agent-page.test.tsx` does.
<!-- @bodyshell:end -->

## Where things are

- The palette, light and dark: `src/theme/light.json` and `dark.json` (truecolor under `colors`, 256-colour values
  under `ansi256`); the 16-colour fallback and the looks of selection and emphasis: `src/theme/palette.ts`.
  `docs/tokens.md` lists each colour with its role and the pairs that must stay readable; `tokens.json` holds the
  same for tools.
- Symbols, Unicode and ASCII: `src/theme/symbols.ts`. Coloured text `T`, framed box `Frame`: `src/ui.tsx`.
- Every text, in English and French: `src/i18n/en.ts` (the reference) and `src/i18n/fr.ts`, same keys.
- The shell (layout, global keys, focus, settings, notifications, dialogs): `src/shell/app.tsx`; what it gives pages
  (`useShell`, `usePageControls`): `src/shell/context.tsx`.
- Pages and their order: `src/pages/index.ts`, one page per file in `src/pages/`.
- Base components: `src/components/`.
<!-- @bodyshell:if agents -->
- The Agent page: `src/pages/agent.tsx`. Its eleven components: `src/agent/components/`. The conversation as data,
  the events and `applyEvent`, the pure function that applies one: `src/agent/events.ts`. Where events come from
  (`AgentSource`): `src/agent/source.ts`; the demo that plays a script: `src/agent/demo.ts`; the state that outlives
  the page's visits (conversation, draft, Always allow): `src/agent/session.tsx`, which the page gives the demo
  (`DemoSession`).
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The Components page, which shows every base component: `src/pages/components.tsx`.
<!-- @bodyshell:end -->
- Settings and `settings.toml`: `src/settings.ts`. Terminal and system detection: `src/terminal.ts`.
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows is a key of `src/i18n/en.ts` and `src/i18n/fr.ts`, shown with `t('key')`; never
   a literal in a component. One text a line, as `'key': 'text'`. Write keys out in full (a table such as `MODE_NAME`
   in `src/i18n/names.ts` when a value picks one): the i18n test fails on a key no source names.
2. Colours come from the theme: `<T tone="accent">`, `theme.color.border`, `theme.selected`; never a written colour.
   A new text on a background must stay readable: `verify` fails below 3:1 for the pairs of `docs/tokens.md`.
3. Characters that are not ASCII (boxes, pointer, ellipsis, arrows) come from `useUi().sym`, so that ASCII mode works.
4. Everything must fit in 80 × 24: the shell tests open every page at that size.
5. A control takes keys only with the focus (`useInput(…, { isActive: focused })`); a page declares its controls in
   focus order with `usePageControls`.
6. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
7. Run `npx create-bodyshell verify` before saying a change is done.
<!-- @bodyshell:if agents -->
8. On the Agent page, components draw the state they are given and never call a model; every change to the
   conversation goes through an event and `applyEvent` (and its test). A real agent replaces the demo as an
   `AgentSource` ([Plugging your agent in](README.md#plugging-your-agent-in)); keep API keys and network code out of the
   template's files.
<!-- @bodyshell:end -->

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- A setting: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Languages](README.md#languages).
- A component: [Components](README.md#components).
- The app's name: [Renaming the app](README.md#renaming-the-app).
<!-- @bodyshell:if agents -->
- The Agent page, its events and keys: [Agent page](README.md#agent-page).
<!-- @bodyshell:end -->
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
