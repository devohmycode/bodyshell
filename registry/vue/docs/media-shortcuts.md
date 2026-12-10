# Media shortcuts

The keyboard shortcuts of a player, and the sheet that lists them. Space or K plays and pauses, J and L move ten seconds, the arrows a step, I and O set the loop, [ and ] change the speed, and `?` opens the sheet (so does `v-model:open`). The keys are listened to on `target`, or the window, where a dialog keeps the keys typed in it; the component exposes its `shortcuts` for a command palette.

- **Module:** `media` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/media-shortcuts`, or `npx create-bodyshell add media-shortcuts` in a project made by create-bodyshell
- **Import:** `import MediaShortcuts from '@/components/ui/bodyshell/MediaShortcuts.vue'`
- **Brings along:** `dialog`, `kbd-key`

## Example

```vue
<div ref="area" class="player" role="group" :aria-label="t('gallery.media.player')" tabindex="0">
  <p class="gallery-note">{{ t('gallery.media.playerHint') }}</p>
  <TransportBar :clock="clock" />
  <div class="gallery-row">
    <AppButton @click="sheet = true">{{ t('gallery.media.shortcuts') }}</AppButton>
    <AppButton @click="palette = true">{{ t('gallery.media.commands') }}</AppButton>
  </div>
  <MediaShortcuts ref="sheetRef" v-model:open="sheet" :clock="clock" :target="area" />
  <CommandPalette v-model:open="palette" :groups="commands" @select="run" />
</div>
```

From [`templates/vue/src/pages/gallery/GalleryMedia.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryMedia.vue#L198), where it builds and runs; the names it uses without defining them come from that page.

## MediaShortcuts

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `clock` | `MediaClock \| null` | required |  |
| `actions` | `MediaShortcutActions` |  | What the player can do beyond its clock: mute, full screen. |
| `target` | `HTMLElement \| null` |  | Where the keys are listened to: the window when it is not given; null while it is not there. |
| `open` (`v-model:open`) | `boolean` | `false` | Whether the sheet of shortcuts is open. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `value: boolean` |  |

## Texts

It reads the vue-i18n keys `player.keys.end`, `player.keys.home`, `player.keys.shift`, `player.keys.space`, `player.shortcuts.back1`, `player.shortcuts.back10`, `player.shortcuts.clearLoop`, `player.shortcuts.end`, `player.shortcuts.faster`, `player.shortcuts.forward1`, `player.shortcuts.forward10`, `player.shortcuts.fullscreen`, `player.shortcuts.help`, `player.shortcuts.jump`, `player.shortcuts.jumpRange`, `player.shortcuts.loopEnd`, `player.shortcuts.loopStart`, `player.shortcuts.mute`, `player.shortcuts.playPause`, `player.shortcuts.slower`, `player.shortcuts.start`, `player.shortcuts.stepBack`, `player.shortcuts.stepForward`, `player.shortcuts.title`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
