# Media timeline

A multitrack timeline: tracks with mute, solo and lock, and clips to drag, trim, split, copy and paste, with snapping, zoom and scrolling at the edges. Every edit goes through a timeline store (shared/timeline.ts), which keeps the history to undo it. A playhead follows a media clock (shared/media.ts), a layer shows the edits someone proposes as ghosts, and files can be dropped on a track.

- **Module:** `media` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/media-timeline`, or `npx create-bodyshell add media-timeline` in a project made by create-bodyshell
- **Import:** `import MediaTimeline from '@/components/ui/bodyshell/MediaTimeline.vue'`
- **Brings along:** `button`, `toggle-button`

## Example

```vue
<!-- Drag, trim at the edges, split with S; Ctrl and the wheel zoom. Files dropped on a track become clips. -->
<TransportBar :clock="clock" />
<MediaTimeline :store="timeline" :clock="clock" :proposal="proposal" @drop-files="addFiles" />
<div class="gallery-row">
  <AppButton :disabled="proposal !== null" @click="proposal = tighten()">{{
    t('gallery.media.propose')
  }}</AppButton>
  <AppButton :disabled="proposal === null" @click="accept">{{ t('gallery.media.accept') }}</AppButton>
  <AppButton :disabled="proposal === null" @click="proposal = null">{{ t('gallery.media.discard') }}</AppButton>
</div>
```

From [`templates/vue/src/pages/gallery/GalleryMedia.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryMedia.vue#L213), where it builds and runs; the names it uses without defining them come from that page.

## MediaTimeline

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `store` | `TimelineStore` | required |  |
| `clock` | `MediaClock \| null` | `null` | The clock of the player, which the playhead follows and a click on the ruler moves. |
| `proposal` | `TimelineProposal \| null` | `null` | Edits someone proposes, shown as ghosts until the application accepts them with applyProposal. |
| `onDropFiles` | `(files: File[], at: TimelineDrop) => void` | `undefined` | Files dropped on a track; the application makes clips of them, with insertClips. |

## Types

The same file exports them.

### TimelineDrop

Where dropped files fell: on a track, at a time.

| Field | Type | Description |
| --- | --- | --- |
| `trackId` | `string` |  |
| `timeMs` | `number` |  |

## Texts

It reads the vue-i18n keys `player.timeline.clip`, `player.timeline.clipPlace`, `player.timeline.copied`, `player.timeline.cut`, `player.timeline.done`, `player.timeline.fit`, `player.timeline.keys`, `player.timeline.lock`, `player.timeline.move`, `player.timeline.mute`, `player.timeline.paste`, `player.timeline.proposed.…`, `player.timeline.redo`, `player.timeline.redone`, `player.timeline.refused.…`, `player.timeline.remove`, `player.timeline.snap`, `player.timeline.solo`, `player.timeline.split`, `player.timeline.timeline`, `player.timeline.trim`, `player.timeline.undo`, `player.timeline.undone`, `player.timeline.zoomIn`, `player.timeline.zoomOut`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
