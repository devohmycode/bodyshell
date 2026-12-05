# Command palette

A searchable list of commands in a dialog, opened by a shortcut such as Ctrl+K. Typing filters the list, arrow keys move, Enter runs the command, Escape closes; `onselect` hears the id of the command run.

- **Module:** `controls` of the Svelte template
- **Install:** `npx shadcn-svelte@latest add https://raw.githubusercontent.com/devohmycode/bodyshell/main/registry/svelte/command-palette.json`, or `npx create-bodyshell add command-palette` in a project made by create-bodyshell
- **Import:** `import CommandPalette from '$lib/components/ui/bodyshell/CommandPalette.svelte'`
- **Brings along:** `kbd-key`

## Example

```svelte
<CommandPalette bind:open={paletteOpen} groups={commands} onselect={onCommand} />
```

From [`templates/svelte/src/pages/gallery/GalleryOverlays.svelte`](https://github.com/devohmycode/bodyshell/blob/main/templates/svelte/src/pages/gallery/GalleryOverlays.svelte#L228), where it builds and runs; the names it uses without defining them come from that page.

## CommandPalette

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `open` (`bind:open`) | `boolean` | required |  |
| `groups` | `CommandGroup[]` | required |  |
| `title` | `string` |  | Names the palette for a screen reader. |
| `placeholder` | `string` |  |  |
| `emptyText` | `string` |  | Shown when no command matches what was typed. |
| `onselect` | `(id: string) => void` |  |  |

## Types

The same file exports them.

### CommandEntry

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |
| `icon?` | `LucideIcon` |  |
| `shortcut?` | `string[]` | The keys of the command's shortcut, shown at the end of its row. |
| `keywords?` | `string` | Other words the search finds the command by. |
| `disabled?` | `boolean` |  |

### CommandGroup

| Field | Type | Description |
| --- | --- | --- |
| `label?` | `string` |  |
| `items` | `CommandEntry[]` |  |

## Texts

It reads the message keys `controls.commandPalette.empty`, `controls.commandPalette.placeholder`, `controls.commandPalette.title`. The registry publishes them, in English and French, in `$lib/components/ui/bodyshell/shared/i18n.svelte.ts`; `setBodyshellLanguage('fr')` from that file switches them.
