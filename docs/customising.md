# Customising a generated project

This guide shows how to change the look of a component, turn visual effects off, declare a command and replay an
agent run in the offline examples. It ends with what each stack offers, so you know where a step does not apply.
The rules behind each step are in [component styles](component-styles.md), [surface effects](surface-effects.md),
[motion](motion.md), [commands](commands.md) and the [agent event stream](agent-events.md).

The code samples are for React and Vue projects, where the four features are complete. Paths are relative to the
generated project. Every sample works without a network connection and without a model.

## Change the look of one component

Four components take a style: `button`, `text-field`, `dropdown-menu` and `card`. A style is a small object of
properties from a fixed list, such as `radius`, `paddingInline`, `density`, `borderRole` or `focusWidth`. The
[vocabulary table](component-styles.md#values-and-units) gives every property and its range.

Users can do this without code. Open **Settings → Appearance**, edit a component in the style editor, then choose
**Apply**. **Export styles** saves the result as `component-styles.json`, and **Import styles** reads it back,
from the same stack or the other one.

In code, put the styles in the preferences. `global` applies to the four components, and `components` holds the
exceptions. This rounds everything but keeps buttons square:

```ts
// React, from a file in src/
import { setPreference } from "./preferences.ts";
setPreference("componentStyles", { global: { radius: 12 }, components: { button: { radius: 0 } } });
```

```ts
// Vue: src/stores/appearance.ts
useAppearanceStore().state.componentStyles = { global: { radius: 12 }, components: { button: { radius: 0 } } }
```

To read the style a component ends up with, call `resolveComponentStyle` from `src/theme/componentStyles.ts`
(React) or `src/appearance/componentStyles.ts` (Vue). The layers apply in this order: defaults, theme, `global`,
then the component's own exception. An invalid value is dropped and its valid siblings are kept.

```ts
import { resolveComponentStyle } from "./theme/componentStyles.ts";

const preferences = { global: { radius: 12 }, components: { button: { radius: 0, nope: 3 } } };
resolveComponentStyle("button", { preferences }); // { radius: 0 }
resolveComponentStyle("card", { preferences });   // { radius: 12 }
```

High contrast and forced colours win over a style. A colour pair below 3:1 is dropped for the readable one it
replaced. Run `npx create-bodyshell verify` after changing the theme's own styles: it checks the contrast of
`tokens.json`.

## Turn visual effects off

**Settings → Appearance** has a main effects switch. Turning it off stops the window wash, backdrop blur and Glass
rendering, and keeps the individual settings for when you turn it back on. The same panel chooses the material of
cards, the sidebar and dialogs: `auto` (the theme's own), `opaque`, `tinted` or `glass`.

The preferences hold the same values. This turns effects off, or keeps them and asks for opaque surfaces:

```ts
// React
setPreference("effectsEnabled", false);
setPreference("surfaceEffects", { material: "opaque" });
```

```ts
// Vue
const { state } = useAppearanceStore()
state.effectsEnabled = false
state.surfaceEffects = { ...state.surfaceEffects, material: 'opaque' }
```

Surfaces become opaque without any setting when the system asks for more contrast or less transparency, or when
the browser cannot blur the backdrop. `surfaceLimit()` in `src/surfaceEffects.ts` tells which condition applies:
`contrast`, `transparency`, `unsupported` or `null`. The saved choice is kept and comes back when the condition goes.

Motion has its own setting, `motion`: `system` follows the system's reduced motion, `reduced` removes movement and
keeps short fades, and `off` removes every transition. The final state is the same in all three.

```ts
setPreference("motion", "off"); // React
useAppearanceStore().state.motion = 'off' // Vue
```

## Declare a command

A command is declared once and shows up in the context menu, the dropdown and the palette that ask for it. The
catalogue is in `src/components/ui/lib/commands.ts` (React) and `src/components/ui/shared/commands.ts` (Vue). React
projects always have it; Vue projects have it with the `controls` module.

```ts
import { createCommandCatalog } from "./components/ui/lib/commands.ts";

const catalog = createCommandCatalog([
  {
    id: "file.rename",
    scope: "files",
    surfaces: ["palette", "context"],
    group: t("files.group"),
    label: t("files.rename"),
    keywords: t("files.renameSynonyms"),
    shortcut: ["F2"],
    available: () => selection.size === 1,
    run: () => renameSelection(),
  },
]);

catalog.items("files", "context"); // the menu's rows, in declaration order
catalog.groups("files");           // the palette's groups
catalog.run("files", "context", "file.rename"); // false if the command cannot run now
catalog.runShortcut("files", ["F2"]);
```

- Build the catalogue with the current translations, and rebuild it when the language changes. Keep the ID and the
  scope stable.
- A duplicate ID, or two equivalent shortcuts in one scope, throw when the catalogue is built. Write `Mod` for the
  key that is ⌘ on Apple systems and Ctrl elsewhere.
- `run` and `runShortcut` check `available` again, so a command whose target changed does nothing.
- Give the catalogue's shortcuts to the shortcut router, so that a key reaches one command at most and never takes
  a text editing key. The [router rules](commands.md#shortcuts-and-text-entry) give the order.

```ts
import { createShortcutRouter } from "./components/ui/lib/commands.ts";

const router = createShortcutRouter();
const remove = router.add(catalog.binding("page", "files")); // call remove() when the page closes
const stop = router.listen(window);
```

## Replay an agent run in the offline examples

The examples never call a model. They show the state they are given. A recorded run is a list of events in the
format of the [agent event stream](agent-events.md): `start`, `text`, `progress`, `tool-start`, `approval`,
`answer`, `tool-end`, `stopped`, `error`, `resume` and `done`, each with the conversation, branch and run it belongs to and a
sequence number.

To drive the components from a recording, copy the reference reducer
[`scripts/agent-events/replay.mjs`](../scripts/agent-events/replay.mjs) and the sample
[`scripts/agent-events/demo.json`](../scripts/agent-events/demo.json) into the project, for example under
`src/agent-replay/`. Neither file has a dependency. Replay a prefix to pause the run, and the rest to finish it:

```js
import { replay } from "./agent-replay/replay.mjs";
import events from "./agent-replay/demo.json"; // in Node, add: with { type: "json" }

const waiting = replay(events.slice(0, 4)); // an edit waits for approval
const history = replay(events.slice(4), waiting); // denied, then the main branch fails, resumes and finishes
```

Each run in `history` has its `state`, accumulated `text` and `calls`. Map a call's state to the tool call
component's status and show a waiting call with the approval component:

```js
const toolCallStatus = { running: "running", done: "success", failed: "error", cancelled: "cancelled" };
for (const run of history)
  for (const call of run.calls)
    console.log(run.branchId, run.runId, call.name, call.state === "waiting" ? "approval" : toolCallStatus[call.state]);
```

Show a call marked `interrupted` with no result as an unknown outcome, not as undone. The galleries' `ReplySession`
and `EditApproval` examples follow the same identities: a decision belongs to one conversation, branch, run and
call, and a resumed run keeps the earlier attempt visible.

## What each stack offers

The four steps above are complete in React and Vue. Other stacks offer part of them with their own mechanisms. A
terminal draws opaque surfaces only and needs no animation: states change at once and are written as words and
marks.

| Stack | Component styles | Effects off | Motion setting | Commands | Agent replay |
| --- | --- | --- | --- | --- | --- |
| react, vue | Editor, export and import (`styles` module) | Main switch, materials, opaque fallback | System, reduced, off | Catalogue, palette, context menu, shortcut router (Vue: `controls`) | Components in `agents`; replay with the reference reducer |
| svelte, solid, angular | Density and corners only | Surface `auto`, `opaque`, `tinted`, `glass`; no main switch | Full, reduced, off, on part of the controls | Ctrl/⌘+K dialog of appearance commands; Svelte's gallery has a palette and a context menu | No `agents` module |
| avalonia | Theme colours, no per-component style | No material; high contrast removes shadows | Reduce motion: follow the system, yes or no | Context menus with keys (`files`, `gallery`); no palette | No `agents` module |
| winui | Theme, accent, material | Mica, Acrylic, solid; follows Windows' transparency and contrast | Follows Windows only | Gallery menu with keys; no palette | No `agents` module |
| gpui | Theme, accent, text size | Window material, solid is opaque | Animations: system, on or off | Ctrl/⌘+B and Ctrl/⌘+1 to 9; no palette or context menu | No `agents` module |
| gpui-ce | Global style tokens | Glass switch for menus and island, solid window | Animations: system, on or off | Context menus and user key bindings; no palette | `agents`: replay of the bundled recording |
| zgx | Accent, fonts, size | Frosted switch, follows reduced transparency | Reduced, following the system | Sidebar context menu, Shift+F10; no palette | No `agents` module |
| dioxus | Theme, accent | Veil on or off; palette blur falls back to opaque | Follows the system only | Ctrl/⌘+K page palette | No `agents` module |
| egui | Theme, accent | Opaque window: egui has no backdrop blur | Reduce motion on or off | Ctrl/⌘+K palette and navigation context menu | No `agents` module |
| slint | Theme, accent, material | Mica, Mica Alt, Acrylic or solid on Windows 11 | Follows Windows only | Ctrl+K page list | No `agents` module |
| pyside, flutter | Theme, accent, compact spacing | Opaque window, no material | Reduce motion on or off | Ctrl+K page search | No `agents` module |
| ink, opentui, textual, ratatui, bubbletea, tview, terminalgui, ftxui | Theme, symbols, colour depth | Always opaque | None needed | Ctrl+P action list for the focus, the page and the app | Demo agent with deny, stop and resume; not the shared event format |
