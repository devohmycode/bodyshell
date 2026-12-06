# Media shortcuts

The keyboard shortcuts of a player, and the sheet that lists them. Space or K plays and pauses, J and L move ten seconds, the arrows a step (with Shift, a second), Home and End go to the ends, 0 to 9 to a tenth of the length, I and O set the loop's ends and X clears it, [ and ] change the speed, M and F mute and fill the screen when the player can. `?` opens the sheet; `mediaShortcuts` (lib/media-shortcuts.ts) gives the same list to a command palette.

- **Module:** `media` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/media-shortcuts`, or `npx create-bodyshell add media-shortcuts` in a project made by create-bodyshell
- **Import:** `import { MediaShortcuts } from "@/components/ui/bodyshell/media-shortcuts"`
- **Brings along:** `button`, `dialog`, `kbd`

## Example

```tsx
<div
  ref={setArea}
  role="group"
  aria-label="Player"
  tabIndex={0}
  className="grid gap-3 rounded-lg border border-dashed p-3 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
>
  <p className="text-sm text-muted-foreground">
    Click here, then: Space plays, J and L move ten seconds, I and O set a loop, ? lists every key.
  </p>
  <TransportBar clock={clock} labels={t.ui.transport} />
  <Row>
    <Button variant="outline" onClick={() => setSheet(true)}>
      Shortcuts
    </Button>
    <Button variant="outline" onClick={() => setPalette(true)}>
      Commands
    </Button>
  </Row>
  <MediaShortcuts clock={clock} target={area} labels={t.ui.shortcuts} open={sheet} onOpenChange={setSheet} />
  <CommandPalette
    groups={commands}
    open={palette}
    onOpenChange={setPalette}
    onSelect={(id) => shortcuts.find((entry) => entry.id === id)?.run()}
    labels={t.ui.commandPalette}
  />
</div>
```

From [`templates/react/src/pages/gallery/MediaGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MediaGallery.tsx#L135), where it builds and runs; the names it uses without defining them come from that page.

## MediaShortcuts

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `clock` | `MediaClock \| null` | required |  |
| `labels` | `MediaShortcutsLabels` | required |  |
| `actions` | `MediaShortcutActions` |  |  |
| `target` | `HTMLElement \| null` |  | Where the keys are listened to: the window when it is not given. |
| `open` | `boolean` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |

## Types

The same file exports them.

### MediaShortcutsLabels

| Field | Type | Description |
| --- | --- | --- |
| `title` | `string` | The title of the sheet. |
| `close` | `string` |  |
| `jumpRange` | `string` | Names the row of the digits in the sheet. |
| `help` | `string` |  |

## Texts

Its `labels` property takes `title`, `close`, `jumpRange`, `help`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
