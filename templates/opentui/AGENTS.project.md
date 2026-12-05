# Bodyshell

Notes for coding agents working on this app. It was started from the `opentui` template of create-bodyshell: a
terminal app on OpenTUI 0.9 and React 19, in TypeScript, run by Bun. [README.md](README.md) says everything at
length; this file is the short version.

## Commands

```bash
bun install                    # once, and again after package.json changes
bun run dev                    # runs the app in this terminal (q quits)
bun run typecheck              # type-checks src/ and test/
bun test                       # the rendering tests, on OpenTUI's test renderer
npx create-bodyshell verify    # after every change: type check, tests, colour contrast
```

`verify` runs `bun run typecheck` and `bun test`, as `bodyshell.json` lists them, then checks that every text stays
readable on what it stands on. A change is done when it passes; `--json` gives its result to a program. The app runs
on Bun (1.3.14 or newer), not on Node.js: use `bun`, never `npm` or `node`, to install, run and test.

The app needs a real terminal; do not try to drive it by hand. Check the interface through the rendering tests:
`renderApp()` in `test/helpers.tsx` draws the whole app on a screen of a size (80 × 24 by default), `press()` sends
keys, `click()` and `wheel()` the mouse, `advance()` moves the clock (a notification goes away, the spinner turns),
and `lines()` gives the screen as text. No test waits for real time: keep it so.
<!-- @bodyshell:if agents -->
The Agent page's demo plays on the renderer's clock (`useClock()`), which the tests move by hand: open the page with
`renderApp({ initialPage: 'agent' })`, send a message, then move the demo on with `advance(ms)`, as
`test/agent-page.test.tsx` does. A lone Esc also moves the clock by 100 ms (the wait that tells it from a longer key).
<!-- @bodyshell:end -->

## Where things are

- The palette, light and dark: `src/theme/light.json` and `dark.json` (truecolor under `colors`, 256-colour values
  under `ansi256`); the 16-colour fallback and the looks of selection and emphasis: `src/theme/palette.ts`; the pass
  that holds each frame to the colour depth: `src/theme/depth.ts`. `docs/tokens.md` lists each colour with its role
  and the pairs that must stay readable; `tokens.json` holds the same for tools.
- Symbols, Unicode and ASCII, and cutting or wrapping a text: `src/theme/symbols.ts`. Coloured text `T`, framed box
  `Frame`: `src/ui.tsx`. Key names and `useKeys`: `src/keys.ts`.
- Every text, in English and French: `src/i18n/en.ts` (the reference) and `src/i18n/fr.ts`, same keys.
- The shell (layout, global keys, focus, settings, notifications, dialogs): `src/shell/app.tsx`; what it gives pages
  (`useShell`, `usePageControls`): `src/shell/context.tsx`; the content area and `Focusable`:
  `src/shell/scroll-view.tsx`.
- Pages and their order: `src/pages/index.ts`, one page per file in `src/pages/`.
- Base components: `src/components/`, one per file.
<!-- @bodyshell:if agents -->
- The Agent page: `src/pages/agent.tsx`. Its eleven components: `src/agent/components/`. The conversation as data,
  the events and `applyEvent`, the pure function that applies one: `src/agent/events.ts`. Where events come from
  (`AgentSource`): `src/agent/source.ts`; the demo that plays a script: `src/agent/demo.ts`; the state that outlives
  the page's visits (conversation, draft, Always allow): `src/agent/session.tsx`.
<!-- @bodyshell:end -->
<!-- @bodyshell:if gallery -->
- The Components page, which shows every base component: `src/pages/components.tsx`.
<!-- @bodyshell:end -->
- Settings and `settings.toml`: `src/settings.ts`. Terminal and system detection: `src/terminal.ts`. Start, end and
  crash: `src/main.tsx`.
- What this project started from (template, version, modules, checks): `bodyshell.json`.

## Rules

1. Every text the interface shows is a key of `src/i18n/en.ts` and `src/i18n/fr.ts`, shown with `t('key')`; never
   a literal in a component. Write keys out in full (a table such as `MODE_NAME` when a value picks one): the i18n
   test fails on a key no source names.
2. Colours come from the theme: `<T tone="accent">`, `theme.color.border`, `theme.selected`; never a written colour,
   and never a `<text>` without a colour (OpenTUI would draw it white). A new text on a background must stay
   readable: `verify` fails below 3:1 for the pairs of `docs/tokens.md`.
3. Reverse video comes from `theme.selected` only: OpenTUI reverses a text properly only when both its colours are
   the terminal's own.
4. Characters that are not ASCII (boxes, pointer, ellipsis, arrows) come from `useUi().sym`, so that ASCII mode works.
5. Everything must fit in 80 × 24 and stay usable at 60 × 20, in both languages: the tests open every page at both
   sizes. A text of several lines takes `<T width={…}>`, which breaks its lines at spaces.
6. A control takes keys only with the focus (`useKeys(focused, …)`); a page declares its controls in focus order with
   `usePageControls` and wraps each in `<Focusable index={i}>`.
7. In OpenTUI a `<box>` lays its children out in a column unless `flexDirection="row"` says otherwise, and texts go
   in `<text>` (here `T`), with `<span>` (a `T` inside a `T`) for a part in another colour.
8. Never edit `bodyshell.json` by hand: create-bodyshell writes it, and `add` and `verify` read it.
9. Run `npx create-bodyshell verify` before saying a change is done.
<!-- @bodyshell:if agents -->
10. On the Agent page, components draw the state they are given and never call a model; every change to the
    conversation goes through an event and `applyEvent` (and its test). A real agent replaces the demo as an
    `AgentSource` ([Plugging your agent in](README.md#plugging-your-agent-in)); keep API keys and network code out of
    the template's files.
<!-- @bodyshell:end -->

## Recipes

- A page: [Adding a page](README.md#adding-a-page).
- The look: [Theme](README.md#theme) and `docs/tokens.md`.
- A setting: [Appearance settings](README.md#appearance-settings).
- A text or a language: [Translations](README.md#translations).
- A component: [Components](README.md#components).
- The app's name: [Renaming the app](README.md#renaming-the-app).
<!-- @bodyshell:if agents -->
- The Agent page, its events and keys: [Agent page](README.md#agent-page).
<!-- @bodyshell:end -->
- A module this project left out comes in with `npx create-bodyshell add <module>` (for example `gallery`), which
  merges the template's code with `git apply --3way`: commit your work first.
