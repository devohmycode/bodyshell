# Transport bar

The bar that drives a player, video or sound. It plays and pauses, steps back and forward (a frame, or a tenth of a second), shows the position as a timecode to edit beside the length, and sets the speed and an A-B loop. Time controls stay disabled while the length is unknown. It drives any media clock (shared/media.ts), such as `useElementClock` gives for an element.

- **Module:** `media` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/transport-bar`, or `npx create-bodyshell add transport-bar` in a project made by create-bodyshell
- **Import:** `import TransportBar from '@/components/ui/bodyshell/TransportBar.vue'`
- **Brings along:** `button`

## Example

```vue
<!-- The clock follows an <audio> or <video> element: useElementClock makes it. -->
<audio ref="element" :src="melody" preload="auto" />
<TransportBar :clock="clock" />
```

From [`templates/vue/src/pages/gallery/GalleryMedia.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryMedia.vue#L188), where it builds and runs; the names it uses without defining them come from that page.

## TransportBar

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `clock` | `MediaClock \| null` | required | The clock of the player; null while there is none, when the bar is disabled. |

## Texts

It reads the vue-i18n keys `player.transport.clearLoop`, `player.transport.loop`, `player.transport.loopEnd`, `player.transport.loopStart`, `player.transport.pause`, `player.transport.play`, `player.transport.position`, `player.transport.rate`, `player.transport.rateValue`, `player.transport.stepBack`, `player.transport.stepForward`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
