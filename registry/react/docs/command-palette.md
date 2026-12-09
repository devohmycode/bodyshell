# Command palette

A command palette in a dialog: a search box over commands in groups, each with an icon and its shortcut keys. Typing narrows the list, also by hidden keywords and without regard to accents; the arrow keys move through it, Enter runs a command, and running one closes the palette. After the CommandPalette of the Bodyshell Vue template, on Base UI.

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
    <Kbd>Ctrl</Kbd>
    <Kbd>K</Kbd>
  </span>
  <CommandPalette
    groups={commandsOf(texts.commands)}
    open={palette}
    onOpenChange={setPalette}
    onSelect={(id) => notify(texts.ran(id))}
    labels={t.ui.commandPalette}
  />
</Row>
```

From [`templates/react/src/pages/gallery/ControlsMore.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/ControlsMore.tsx#L370), where it builds and runs; the names it uses without defining them come from that page.

## CommandPalette

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `groups` | `ReadonlyArray<CommandGroup>` | required |  |
| `open` | `boolean` | required |  |
| `onOpenChange` | `(open: boolean) => void` | required |  |
| `onSelect` | `(id: string) => void` | required | A command was run; the palette is closed by then. |
| `labels` | `CommandPaletteLabels` | required |  |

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

### CommandPaletteLabels

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` | Names the palette for a screen reader. |
| `placeholder` | `string` |  |
| `empty` | `string` | Shown when no command matches what was typed. |

## Texts

Its `labels` property takes `title`, `placeholder`, `empty`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
