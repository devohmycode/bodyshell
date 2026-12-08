# Glass swap

A label that changes as the liquid-glass kit's GlassSwap does: text comes in letter by letter, an icon rises in as one piece. Each letter comes out of a blur and the dark, an icon out of a soft blur. Nothing plays for what is there from the start; under reduced motion the new label fades in.

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-swap`, or `npx create-bodyshell add glass-swap` in a project made by create-bodyshell
- **Import:** `import GlassSwap from '@/components/ui/bodyshell/GlassSwap.vue'`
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

## GlassSwap

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `text` | `string` | `undefined` | The label as text: it comes in letter by letter. Leave it out to put anything else in the slot. |
| `swapKey` | `string` | `undefined` | What tells one label from the next when it is not text (an icon's name). |
| `tempo` | `SwapTempo` | `undefined` | The tempo of the change: the GlassConfig's around, else default; quick plays it in 250 ms. |
| `whole` | `boolean` | `false` | Text rises in as one piece too, as an icon does. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  | The label when it is not text: an icon, for instance, rises in as one piece. |
