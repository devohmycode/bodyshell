# Glass sweep

A glass button that turns its GlassStage behind a wave of colour. While its action runs the stage leans in towards the button (1.5 s at least); when it is done the stage is struck further in, `turn` lets the page change what the stage shows, and a ring of colour opens from under the button with the new page behind it, bending and blurring the picture as it passes and leaving its colour on the edges. Through a template ref it turns the stage from a side too. Under reduced motion, or without WebGL2, the page simply changes. Values from the liquid-glass kit (glass-sweep.ts) and, for the wave, Distortion Waves by Jakub Antalik (MIT; see shared/glass/sweep.ts).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-sweep`, or `npx create-bodyshell add glass-sweep` in a project made by create-bodyshell
- **Import:** `import GlassSweep from '@/components/ui/bodyshell/GlassSweep.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--pay">
  <div class="glass-backdrop" aria-hidden="true" />
  <div class="glass-receipt">
    <p v-if="payment === 'paid'" class="glass-receipt__figure glass-receipt__figure--paid">
      {{ t('gallery.glassDemo.sweep.paid') }}
    </p>
    <template v-else>
      <p class="glass-receipt__figure">{{ t('gallery.glassDemo.sweep.price') }}</p>
      <p class="glass-receipt__order">{{ t('gallery.glassDemo.sweep.order') }}</p>
    </template>
  </div>
  <button
    v-if="payment === 'paid' && settled"
    type="button"
    class="glass-receipt__back"
    data-glass-skip=""
    @click="backToOrder"
  >
    {{ t('gallery.glassDemo.sweep.back') }}
  </button>
  <GlassSweep
    ref="sweeper"
    :colors="SUCCESS"
    :aria-disabled="payment === 'paid'"
    :on-action="pay"
    @turn="payment = 'paid'"
    @settled="settled = true"
  >
    <GlassSwap
      :text="
        payment === 'idle'
          ? t('gallery.glassDemo.sweep.pay')
          : payment === 'paying'
            ? t('gallery.glassDemo.sweep.paying')
            : t('gallery.glassDemo.sweep.paid')
      "
    />
  </GlassSweep>
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L1207), where it builds and runs; the names it uses without defining them come from that page.

## GlassSweep

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `onAction` | `() => unknown` | `undefined` | The work the button starts: the stage leans in until it settles (a rejection lets the stage go). |
| `colors` | `GlassSweepColors` | `undefined` | The wave's colours: deep, vivid, light, pale (any CSS colour or theme token); the kit's own palette by default. |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `turn` |  | The work is done: change what the stage shows now, and the wave uncovers it. |
| `settled` |  | The wave has crossed. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  | The label: a GlassSwap changes it letter by letter. |
