# Timeline

A multitrack timeline: tracks with mute, solo and lock, and clips to drag, trim, split, copy and paste, with snapping, zoom and scrolling at the edges. Every edit goes through a timeline store (lib/timeline.ts), which keeps the history to undo it. A playhead follows a media clock (lib/media.ts), a layer shows the edits someone proposes as ghosts, and files can be dropped on a track.

- **Module:** `media` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/timeline`, or `npx create-bodyshell add timeline` in a project made by create-bodyshell
- **Import:** `import { Timeline } from "@/components/ui/bodyshell/timeline"`
- **Brings along:** `button`, `toggle-button`

## Example

```tsx
{/* Drag, trim at the edges, split with S; Ctrl and the wheel zoom. Files dropped on a track become clips. */}
<TransportBar clock={clock} labels={t.ui.transport} />
<Timeline
  store={timeline}
  clock={clock}
  labels={t.ui.timeline}
  proposal={proposal}
  onDropFiles={(files, at) =>
    timeline.apply(
      insertClips(
        timeline.getState().project,
        files.map((file, index) => ({
          id: file.name,
          trackId: at.trackId,
          label: file.name,
          startMs: at.timeMs + index * 3000,
          durationMs: 3000,
        })),
      ),
      texts.insert,
    )
  }
/>
<Row>
  <Button variant="outline" disabled={proposal !== null} onClick={() => setProposal(tighten(texts))}>
    {texts.propose}
  </Button>
  <Button
    variant="outline"
    disabled={proposal === null}
    onClick={() => {
      if (
        proposal !== null &&
        timeline.apply(applyProposal(timeline.getState().project, proposal), proposal.label).ok
      )
        setProposal(null);
    }}
  >
    {texts.accept}
  </Button>
  <Button variant="outline" disabled={proposal === null} onClick={() => setProposal(null)}>
    {texts.discard}
  </Button>
</Row>
```

From [`templates/react/src/pages/gallery/MediaGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MediaGallery.tsx#L188), where it builds and runs; the names it uses without defining them come from that page.

## Timeline

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `store` | `TimelineStore` | required |  |
| `clock` | `MediaClock \| null` | `null` | The clock of the player, which the playhead follows and a click on the ruler moves. |
| `labels` | `TimelineLabels` | required |  |
| `proposal` | `TimelineProposal \| null` | `null` | Edits someone proposes, shown as ghosts until the application accepts them with applyProposal. |
| `onDropFiles` | `(files: File[], at: TimelineDrop) => void` |  | Files dropped on a track; the application makes clips of them, with insertClips. |
| `className` | `string` |  |  |

## Types

The same file exports them.

### TimelineLabels

| Field | Type | Description |
| --- | --- | --- |
| `timeline` | `string` | Names the whole timeline. |
| `clip` | `string` | What a clip is, said after its name. |
| `keys` | `string` | Tells how to work the clips with the keys. |
| `mute` | `string` |  |
| `solo` | `string` |  |
| `lock` | `string` |  |
| `undo` | `string` |  |
| `redo` | `string` |  |
| `split` | `string` |  |
| `remove` | `string` |  |
| `snap` | `string` |  |
| `zoomIn` | `string` |  |
| `zoomOut` | `string` |  |
| `fit` | `string` |  |
| `move` | `string` | Names the edits that undo and redo name, with split, remove, mute, solo and lock. |
| `trim` | `string` |  |
| `cut` | `string` |  |
| `paste` | `string` |  |
| `clipPlace` | `(label: string, start: string, end: string) => string` | Says a clip and where it is, from its start to its end. |
| `proposed` | `(label: string, change: TimelineGhost["change"]) => string` | Names a proposed edit: a clip added, changed or removed. |
| `done` | `(label: string) => string` | Says an edit done, by its name. |
| `refused` | `(reason: EditRefusal) => string` | Says why an edit was refused. |
| `undone` | `(label: string) => string` |  |
| `redone` | `(label: string) => string` |  |
| `copied` | `(count: number) => string` |  |

### TimelineDrop

Where dropped files fell: on a track, at a time.

| Field | Type | Description |
| --- | --- | --- |
| `trackId` | `string` |  |
| `timeMs` | `number` |  |

## Texts

Its `labels` property takes `timeline`, `clip`, `keys`, `mute`, `solo`, `lock`, `undo`, `redo`, `split`, `remove`, `snap`, `zoomIn`, `zoomOut`, `fit`, `move`, `trim`, `cut`, `paste`, `clipPlace`, `proposed`, `done`, `refused`, `undone`, `redone`, `copied`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
