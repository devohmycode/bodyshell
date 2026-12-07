# Glass button

A button of liquid glass on a GlassStage: it swells under the pointer, grows when pressed, follows a held pointer a little and swings back. It flashes where it was pressed and keeps a soft light there while held. Two glass buttons pulled together melt into one body, and a little of their light crosses over.

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-button`, or `npx create-bodyshell add glass-button` in a project made by create-bodyshell
- **Import:** `import GlassButton from '@/components/ui/bodyshell/GlassButton.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassButton class="glass-demo__wide" @click="answer(0)">
  <GlassSwap :text="done[0] ? t('gallery.glassDemo.button.done') : t('gallery.glassDemo.button.rest')" />
</GlassButton>
<GlassButton
  class="glass-demo__round"
  :aria-label="done[1] ? t('gallery.glassDemo.button.added') : t('gallery.glassDemo.button.add')"
  @click="answer(1)"
>
  <GlassSwap :swap-key="done[1] ? 'check' : 'plus'">
    <Check v-if="done[1]" aria-hidden="true" />
    <Plus v-else aria-hidden="true" />
  </GlassSwap>
</GlassButton>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L432), where it builds and runs; the names it uses without defining them come from that page.

## GlassButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `pull` | `boolean` | `true` | Whether the glass follows a held pointer a little and swings back when let go (on by default). |
| `cover` | `number` | `undefined` | How much of the stage's tint covers the glass, 0 to 1 (the stage's lens setting by default; 0.6 reads well over any backdrop). |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  | The label: a GlassSwap changes it letter by letter. |
