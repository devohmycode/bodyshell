# Glass card

A card of frosted liquid glass that content sits on: it blurs, saturates and tints what lies behind it, and its rim pulls the picture towards the centre. It has no light of its own but where it is pressed. Values from the liquid-glass kit (glass-card.tsx).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-card`, or `npx create-bodyshell add glass-card` in a project made by create-bodyshell
- **Import:** `import GlassCard from '@/components/ui/bodyshell/GlassCard.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--cards">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      v-for="row in [0, 1]"
      :key="row"
      class="glass-capsules"
      :class="row === 0 ? 'glass-capsules--top' : 'glass-capsules--bottom'"
    >
      <div
        v-for="index in 16"
        :key="index"
        class="glass-capsule"
        :style="{ background: `hsl(var(${CAPSULES[(index - 1 + row * 3) % CAPSULES.length]}))` }"
      />
    </div>
    <div class="glass-fade glass-fade--left" />
    <div class="glass-fade glass-fade--right" />
  </div>
  <GlassCard class="glass-weather" role="group" :aria-label="t('gallery.glassDemo.card.weather')">
    <p class="glass-weather__city">{{ t('gallery.glassDemo.card.city') }}</p>
    <p class="glass-weather__temperature">{{ t('gallery.glassDemo.card.temperature') }}</p>
    <p class="glass-weather__sky">
      <Cloud aria-hidden="true" />
      {{ t('gallery.glassDemo.card.sky') }}
    </p>
    <p class="glass-weather__range">{{ t('gallery.glassDemo.card.range') }}</p>
  </GlassCard>
  <GlassCard class="glass-agenda" role="group" :aria-label="t('gallery.glassDemo.card.today')">
    <p class="glass-agenda__day">{{ weekday }}</p>
    <p class="glass-agenda__date">{{ today }}</p>
    <div v-for="item in agenda" :key="item.title" class="glass-agenda__item">
      <i class="glass-agenda__mark" :style="{ background: item.mark }" />
      <span>
        <b class="glass-agenda__title">{{ item.title }}</b>
        <small class="glass-agenda__when">{{ item.when }}</small>
      </span>
    </div>
  </GlassCard>
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L722), where it builds and runs; the names it uses without defining them come from that page.

## GlassCard

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `radius` | `number` | `28` | The corner radius in pixels, for the card and its glass. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  | What sits on the card. |
