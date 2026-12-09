# Transport bar

The bar that drives a player, video or sound. It plays and pauses, steps back and forward (a frame, or a tenth of a second), shows the position as a timecode to edit beside the length, and sets the speed and an A-B loop. Time controls stay disabled while the length is unknown. It drives any media clock (lib/media.ts), such as `useElementClock` gives for an element.

- **Module:** `media` of the React template
- **Install:** `npx shadcn@latest add @bodyshell/transport-bar`, or `npx create-bodyshell add transport-bar` in a project made by create-bodyshell
- **Import:** `import { TransportBar } from "@/components/ui/bodyshell/transport-bar"`
- **Brings along:** `button`, `dropdown-menu`

## Example

```tsx
{/* The clock follows an <audio> or <video> element: useElementClock makes it. */}
<audio ref={setElement} src={melodyUrl()} preload="auto" />
<TransportBar clock={clock} labels={t.ui.transport} />
```

From [`templates/react/src/pages/gallery/MediaGallery.tsx`](https://github.com/devohmycode/bodyshell/blob/main/templates/react/src/pages/gallery/MediaGallery.tsx#L133), where it builds and runs; the names it uses without defining them come from that page.

## TransportBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `clock` | `MediaClock \| null` | required | The clock of the player; null while there is none, when the bar is disabled. |
| `labels` | `TransportBarLabels` | required |  |
| `className` | `string` |  |  |

## Types

The same file exports them.

### TransportBarLabels

| Field | Type | Description |
| --- | --- | --- |
| `play` | `string` |  |
| `pause` | `string` |  |
| `stepBack` | `string` |  |
| `stepForward` | `string` |  |
| `position` | `string` | Names the timecode field. |
| `rate` | `string` | Names the speed menu. |
| `rateValue` | `(rate: number) => string` |  |
| `loopStart` | `string` |  |
| `loopEnd` | `string` |  |
| `clearLoop` | `string` |  |
| `loop` | `(start: string, end: string) => string` | Says the loop set, from its start to its end, as timecodes. |

## Texts

Its `labels` property takes `play`, `pause`, `stepBack`, `stepForward`, `position`, `rate`, `rateValue`, `loopStart`, `loopEnd`, `clearLoop`, `loop`. English and French sets are in `components/ui/bodyshell/lib/labels-en.ts` and `labels-fr.ts`.
