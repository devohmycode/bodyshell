# Command palette

A command palette in a dialog: a search box over commands in groups, each with an icon and its shortcut keys. Typing narrows the list, also by hidden keywords, and picking a command closes the palette. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/command-palette`, or `npx create-bodyshell add command-palette` in a project made by create-bodyshell
- **Import:** `import CommandPalette from '@/components/ui/bodyshell/CommandPalette.vue'`
- **Brings along:** `kbd-key`

## Example

```vue
<CommandPalette v-model:open="paletteOpen" :groups="commands" @select="onCommand" />
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L374), where it builds and runs; the names it uses without defining them come from that page.

## CommandPalette

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `groups` | `CommandGroup[]` | required |  |
| `title` | `string` |  | Names the palette for a screen reader. |
| `placeholder` | `string` |  |  |
| `emptyText` | `string` |  | Shown when no command matches what was typed. |
| `open` (`v-model:open`) | `boolean` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `select` | `id: string` |  |
| `update:open` | `value: boolean` |  |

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

## Texts

It reads the vue-i18n keys `controls.commandPalette.empty`, `controls.commandPalette.placeholder`, `controls.commandPalette.title`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
