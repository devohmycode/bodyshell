# Command palette

A command palette in a dialog: a search box over commands in groups, each with an icon and its shortcut keys. Typing ranks the commands: the whole label first, then its beginning, its words, the hidden keywords, and last words with a small typing mistake, never minding case or accents. With nothing typed, favourites and recent commands come first. Filters can narrow the list, and picking a command closes the palette. Shortcuts show as the system shows them, ⌘ on a Mac, and keys typed while an input method composes are left to it. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/command-palette`, or `npx create-bodyshell add command-palette` in a project made by create-bodyshell
- **Import:** `import CommandPalette from '@/components/ui/bodyshell/CommandPalette.vue'`
- **Brings along:** `kbd-key`

## Example

```vue
<CommandPalette
  v-model:open="paletteOpen"
  v-model:filter="paletteFilter"
  :groups="commands"
  :favourites="[...remembered.favourites]"
  :recent="[...remembered.recent]"
  :filters="paletteFilters"
  @select="runFromPalette"
  @toggle-favourite="remembered = memory.toggleFavourite($event, allowed)"
  @clear-history="remembered = memory.clearHistory(allowed)"
/>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L644), where it builds and runs; the names it uses without defining them come from that page.

## CommandPalette

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `groups` | `CommandGroup[]` | required |  |
| `title` | `string` |  | Names the palette for a screen reader. |
| `placeholder` | `string` |  |  |
| `emptyText` | `string` |  | Shown when no command matches what was typed. |
| `favourites` | `string[]` | `undefined` | The IDs of the favourite commands, in their order; given, the palette can add and remove them. |
| `recent` | `string[]` | `undefined` | The IDs of the commands run lately, newest first; given, the palette can clear them. |
| `filters` | `CommandFilter[]` | `[]` |  |
| `platform` | `ShortcutPlatform` | `undefined` | Shows shortcuts as Apple systems do, or as others do. Found from the browser by default. |
| `open` (`v-model:open`) | `boolean` | required |  |
| `filter` (`v-model:filter`) | `string` |  | The ID of the chosen filter. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `id: string` |  |
| `toggleFavourite` | `id: string` |  |
| `clearHistory` |  |  |
| `update:open` | `value: boolean` |  |
| `update:filter` | `value: string` |  |

## Types

The same file exports them.

### CommandEntry

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |
| `icon?` | `Component` |  |
| `shortcut?` | `string[]` | The keys of the command's shortcut, shown at the end of its row. |
| `keywords?` | `string` | Other words the search finds the command by. |
| `disabled?` | `boolean` |  |

### CommandGroup

| Field | Type | Description |
| --- | --- | --- |
| `label?` | `string` |  |
| `items` | `CommandEntry[]` |  |

### CommandFilter

A button above the list that narrows it, such as a scope of the app.

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |

## Texts

It reads the vue-i18n keys `controls.commandPalette.addFavourite`, `controls.commandPalette.clearHistory`, `controls.commandPalette.empty`, `controls.commandPalette.favourite`, `controls.commandPalette.favourites`, `controls.commandPalette.filters`, `controls.commandPalette.keys.alt`, `controls.commandPalette.keys.backspace`, `controls.commandPalette.keys.ctrl`, `controls.commandPalette.keys.delete`, `controls.commandPalette.keys.enter`, `controls.commandPalette.keys.escape`, `controls.commandPalette.keys.meta`, `controls.commandPalette.keys.shift`, `controls.commandPalette.keys.space`, `controls.commandPalette.placeholder`, `controls.commandPalette.recent`, `controls.commandPalette.removeFavourite`, `controls.commandPalette.title`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
