# Sharing commands across menus and the palette

The [React catalogue](../templates/react/src/components/ui/lib/commands.ts) and the
[Vue catalogue](../templates/vue/src/components/ui/shared/commands.ts) ship with the controls module
and the `command-palette` registry item. They use the same API. Existing menus and palettes still
accept their own items and callbacks.

Define each action once. Build the catalogue with the current translations and rebuild it on a
language change. Keep the ID and scope stable. The example uses the application's translation
function, selection and rename action.

```ts
const catalog = createCommandCatalog([
  {
    id: "file.rename",
    scope: "files",
    surfaces: ["palette", "context"],
    group: t("files.group"),
    label: t("files.rename"),
    keywords: t("files.renameSynonyms"),
    shortcut: ["F2"],
    available: () => selection.canRename(),
    run: () => selection.rename(),
  },
])

const contextItems = catalog.items("files", "context")
const paletteGroups = catalog.groups("files")
```

- Use `items(scope, surface)` for a flat list in declaration order. The surfaces are `context`,
  `dropdown` and `palette`. Use `groups(scope)` for palette items grouped by translated group label
  in order of first appearance. Palette search includes both the label and the optional keywords.
- Pass the icon type to `createCommandCatalog<Icon>` when using icons. Menus can also use
  `checked()`, `separated` and `danger`. Refresh the list when selection or check state changes.
- On selection, pass the originating surface and the selected ID to
  `catalog.run("files", "context", id)`. An unknown ID, a different scope or a surface excluded
  by the definition returns `false`. Both dispatch paths check availability again before invoking
  the action, even when the displayed item was enabled.
- Register a shortcut as one key with optional modifiers. Duplicate IDs anywhere and equivalent
  shortcuts within one scope throw during construction. For example, `Control+Shift+P` and
  `Shift+Ctrl+p` conflict. Different scopes can reuse a shortcut. Write `Mod` for the key that
  is ⌘ on Apple systems and Ctrl elsewhere. The catalogue reads the platform from the browser;
  pass `createCommandCatalog(definitions, { platform: "apple" })` to choose it, as tests do.
- `catalog.runShortcut("files", ["F2"])` runs the command bound to a chord in a scope.
  An incomplete or unknown chord returns `false`, and so does a command that cannot run at that
  moment. `catalog.binds(scope, keys)` says whether a scope has the chord at all.
  Rebuild the catalogue to change its definitions. It takes a snapshot of the registered actions,
  surfaces and shortcuts, while the callbacks still read live state. The
  [shortcut router](#shortcuts-and-text-entry) decides which scope hears a key.

## Searching the palette

Both palettes rank commands with `searchCommands(items, query)` from the catalogue file. Case,
accents and the ligatures œ, æ and ß never count, so `parametres` finds `Paramètres`. A whole
label comes first, then a label that begins with the search, labels whose words begin with the
words typed, words inside the label, then words found in the keywords. Last come words with a
small typing mistake: one edit from four letters, two from eight, a swap of neighbours counting
as one, fewer mistakes first. Shorter words must be exact. Equal matches keep their declared
order. Punctuation alone is looked for as written. `commandRank(item, query)` gives the rank,
lower being better, or `undefined` when the command does not match.

With a search, the palette shows one list from the best match down. With nothing typed, it shows
the favourites, then the recent commands, then the groups with the rest. Each command appears
once. Every option is optional, so the palette works as before without them:

- `favourites` and `recent` take command IDs. A favourite carries a star and the word
  “favourite” for a screen reader. A button under the list adds or removes the highlighted
  command; another clears the history and returns to the search box. In Vue, listen to
  `toggle-favourite` and `clear-history`. In React, pass `onToggleFavourite` and
  `onClearHistory` with the labels `favourites`, `favourite`, `recent`, `addFavourite`,
  `removeFavourite` and `clearHistory`.
- `filters` lists buttons above the list, such as the scopes of the catalogue, and `filter` the
  chosen one (`v-model:filter` in Vue, `onFilterChange` in React). The app passes the groups of
  the chosen scope, then runs a selection in the scope that accepts it.

`createCommandMemory(storage, key, limit)` keeps the favourites and the last `limit` commands,
five by default, under an app's own key in `localStorage` or any object with `getItem` and
`setItem`. It keeps IDs only, never labels or searches. Each call takes the IDs the app allows,
usually those of its palette: `read(allowed)`, `toggleFavourite(id, allowed)`,
`record(id, allowed)` after a successful run, and `clearHistory(allowed)`, which keeps the
favourites. An unknown ID is ignored. A command or module removed since the last visit
disappears at once and leaves the storage at the next change. An unreadable or full storage
gives an empty memory that lasts as long as the page.

See the [React gallery](../templates/react/src/pages/gallery/ControlsMore.tsx) and
[Vue gallery](../templates/vue/src/pages/gallery/GalleryOverlays.vue) for the shared Rename action,
a palette with scope filters, favourites and history, and shortcuts at each layer.
Run `node --test scripts/test-command-catalog.mjs` with Node 22.18 or later to exercise both catalogues,
including searches in English and French. The full profile also tests the rendered menus and palette in
Chromium, in both languages.

## Shortcuts and text entry

A key press runs one action at most. `createShortcutRouter()` from the catalogue file gives each
press to one binding, in the order of [keyboard priority](interactions.md#focus-and-keys):

1. While an input method composes text, the keys are its own, Enter and Escape included. The
   router and both palettes ignore a key press whose `isComposing` is set or whose key code
   is 229.
2. The browser and the system keep their keys: Tab with any modifier, F5, F11, F12, Alt+F4,
   the Windows key, and Mod with W, T, N, Q, R or L.
3. A field keeps the keys that edit text: characters with or without Shift, Option or AltGr,
   moving and selecting, deleting, Enter, Space, Tab, select all, the clipboard and undo. On a
   Mac, Control with a letter that edits a line stays in the field too. A field is an `input`
   that takes text, a `textarea`, a `select`, an editable area, or a textbox, searchbox,
   combobox or spinbutton role. Ctrl+Enter, F2 or Ctrl+K still reach the bindings.
4. The most recent open `dialog` binding takes the key, after any component inside it that has
   the focus. It blocks everything behind it, even keys it does not claim. A dialog, an alert or
   a menu that has no binding blocks the page and the app the same way.
5. Otherwise the `component` bindings whose element holds the focus answer, the innermost first,
   then the `page` bindings, then the `app` bindings. The most recent binding of a layer comes
   first.

The first binding that claims the chord takes it and consumes the event, even when its command
cannot run at that moment. The key then does not fall to a lower layer. A key held down repeats
only a binding added with `repeat: true`. A key that an element already handled, with
`preventDefault()`, is left alone.

The React layout listens once through `src/shortcuts.ts`. Pages register on that same router.
The sidebar uses Mod+B at application level and leaves the chord to text fields and editors.

```ts
const router = createShortcutRouter()
const stop = router.listen() // on window; call stop() when the view goes away
router.add(catalog.binding("app", "app"))
router.add(catalog.binding("component", "files", { element: () => fileList }))
router.add({
  layer: "dialog",
  active: () => paletteOpen,
  claims: (keys) => sameShortcut(keys, ["Mod", "K"], router.platform),
  run: () => {
    closePalette()
    return true
  },
})
```

`catalog.binding(layer, scope, fields)` answers the shortcuts of one scope. It holds that
catalogue: when the catalogue is rebuilt, add a new binding and remove the old one with the
function `add` returned, as the React gallery does. Or write `claims` and `run` to read the
current catalogue, as the Vue gallery does. `active` turns a binding off, such as a closed dialog. `shortcutOf(event)`,
`isComposing(event)`, `editsText(keys)`, `reservedShortcut(keys)` and `isEditable(element)` are
the rules above, one by one.

Show a shortcut as the platform does with `formatShortcut(keys, { names })`, one string per key,
or `shortcutText(keys, { names })`, one string. Apple systems get signs in the order ⌃⌥⇧⌘, so
`["Mod", "Shift", "P"]` shows as ⇧⌘P. Elsewhere it shows as Ctrl+Shift+P, with the names the app
passes for its language: Maj for Shift, Suppr for Delete and Échap for Escape in French. The
templates keep these names under `commandPalette.keys` in their translations. Both palettes
format the shortcuts of their rows. In React, pass the names as `labels.keys`; the Vue palette
reads them itself. Both palettes take a `platform` property, and both functions a `platform`
option, to show another system's keys.

## Context actions on a selection

The file samples in both galleries keep a selection of stable IDs. Open the menu on a file by
right-clicking, pressing and holding or using the Menu key or Shift+F10. Opening on a selected
file keeps the group. Opening on another file targets that file alone. Check the selection again
before applying an action and after a confirmation. The examples change only the in-memory list.

Use the [React menu parts](../templates/react/src/components/ui/context-menu.tsx) or
[Vue menu entries](../templates/vue/src/components/ui/ContextMenu.vue) for a second level.
Keep independent switches separate from the radio group for a single view choice. Explain why
an unavailable action is disabled. Escape closes one level at a time and returns focus to the
opener. If the opener was deleted, focus a surviving file or the restore button.

## Checking command parity

Generate React and Vue with `--profile full`, then with `--profile full --without agents`.
Run `verify` in each project after installing its dependencies. The Playwright project
`commands` runs after the other gallery tests with one worker. It compares menus, shortcuts
and palette results for the same selection across 1,000 commands (800 without Agents).
It also checks focus after cancellation and tries shortcuts from the removed module.

Search timing runs from the key event to the first animation frame after the results change.
The first key replaces the grouped list and has a 250 ms budget. Subsequent keys have 100 ms.
Each query runs three times. The test compares the best time for each changed prefix with
its budget, so a pass does not rule out occasional delays under load. Vue measures its page in a
production build (`tests/components/command-parity/vite.config.ts`): its development build checks each
component it creates, which makes the first key about twice as slow as what users get.
