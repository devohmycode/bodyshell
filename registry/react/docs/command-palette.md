# Command palette

A command palette in a dialog: a search box over commands in groups, each with an icon and its shortcut keys. Typing ranks the commands: the whole label first, then its beginning, its words, the hidden keywords, and last words with a small typing mistake, never minding case or accents. With nothing typed, favourites and recent commands come first. Filters can narrow the list. The arrow keys move through it, Enter runs a command, and running one closes the palette. Shortcuts show as the system shows them, ⌘ on a Mac, and keys typed while an input method composes are left to it. After the CommandPalette of the Bodyshell Vue template, on Base UI.

- **Module:** `controls` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/command-palette`, or `npx create-bodyshell add command-palette` in a project made by create-bodyshell
- **Import:** `import { CommandPalette } from "@/components/ui/bodyshell/command-palette"`
- **Brings along:** `kbd`

## Example

```tsx
<Row>
  <Button variant="outline" onClick={() => setPalette(true)}>
    {texts.openPalette}
  </Button>
  <span className="flex gap-1">
    {formatShortcut(PALETTE_SHORTCUT, { names: keyNames }).map((key) => (
      <Kbd key={key}>{key}</Kbd>
    ))}
  </span>
  <CommandPalette
    groups={filter === "all" ? scopes.flatMap((scope) => catalog.groups(scope)) : catalog.groups(filter)}
    open={palette}
    onOpenChange={setPalette}
    onSelect={(id) => {
      if (scopes.some((scope) => catalog.run(scope, "palette", id))) setRemembered(memory.record(id, allowed));
    }}
    labels={t.ui.commandPalette}
    favourites={remembered.favourites}
    recent={remembered.recent}
    onToggleFavourite={(id) => setRemembered(memory.toggleFavourite(id, allowed))}
    onClearHistory={() => setRemembered(memory.clearHistory(allowed))}
    filters={[
      { id: "all", label: texts.commands.all },
      { id: "files", label: texts.commands.files },
      { id: "app", label: texts.commands.app },
    ]}
    filter={filter}
    onFilterChange={(id) => setFilter(id === "files" || id === "app" ? id : "all")}
  />
</Row>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L577), where it builds and runs; the names it uses without defining them come from that page.

## CommandPalette

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `groups` | `ReadonlyArray<CommandGroup>` | required |  |
| `open` | `boolean` | required |  |
| `onOpenChange` | `(open: boolean) => void` | required |  |
| `onSelect` | `(id: string) => void` | required | A command was run; the palette is closed by then. |
| `labels` | `CommandPaletteLabels` | required |  |
| `favourites` | `ReadonlyArray<string>` | `[]` | The IDs of the favourite commands, in their order. Unknown IDs are left out. |
| `recent` | `ReadonlyArray<string>` | `[]` | The IDs of the commands run lately, newest first. Unknown IDs are left out. |
| `onToggleFavourite` | `(id: string) => void` |  |  |
| `onClearHistory` | `() => void` |  |  |
| `filters` | `ReadonlyArray<CommandFilter>` | `[]` |  |
| `filter` | `string` |  | The ID of the chosen filter. |
| `onFilterChange` | `(id: string) => void` |  |  |
| `platform` | `ShortcutPlatform` |  | Shows shortcuts as Apple systems do, or as others do. Found from the browser by default. |

## Types

The same file exports them.

### CommandEntry

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |
| `icon?` | `ReactNode` |  |
| `shortcut?` | `ReadonlyArray<string>` | The keys of the command's shortcut, shown at the end of its row. |
| `keywords?` | `string` | Other words the search finds the command by. |
| `disabled?` | `boolean` |  |

### CommandGroup

| Field | Type | Description |
| --- | --- | --- |
| `label?` | `string` |  |
| `items` | `ReadonlyArray<CommandEntry>` |  |

### CommandFilter

A button above the list that narrows it, such as a scope of the app.

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `label` | `string` |  |

### CommandPaletteLabels

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` | Names the palette for a screen reader. |
| `placeholder` | `string` |  |
| `empty` | `string` | Shown when no command matches what was typed. |
| `favourites?` | `string` | The heading of the favourite commands. |
| `favourite?` | `string` | Read after a favourite command's name. |
| `recent?` | `string` | The heading of the commands run lately. |
| `filters?` | `string` | Names the row of filters. |
| `addFavourite?` | `(label: string) => string` |  |
| `removeFavourite?` | `(label: string) => string` |  |
| `clearHistory?` | `string` |  |
| `keys?` | `ShortcutNames` | The names of keys in shortcuts, on systems other than Apple's. |

## Texts

Its `labels` property takes `title`, `placeholder`, `empty`, `favourites`, `favourite`, `recent`, `filters`, `addFavourite`, `removeFavourite`, `clearHistory`, `keys`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
