# Glass accordion

An accordion of liquid glass on a GlassStage: glass pills that each grow into a card, width and height together over 0.45 s, while the others make room. The label leaves at once, the content rises in 150 ms later, and the card takes the soft light of a choice as it opens. While one is open, glass buttons step to the card before or after it and close it (Escape closes it too). Up to five items; the close button sits at the stage's top right, so put the accordion straight in its GlassStage. The content of each item goes in the slot named after its value. Values from the liquid-glass kit (glass-accordion.tsx).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-accordion`, or `npx create-bodyshell add glass-accordion` in a project made by create-bodyshell
- **Import:** `import GlassAccordion from '@/components/ui/bodyshell/GlassAccordion.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--taller">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 32px; right: 20%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--muted))"
    />
    <div
      class="glass-shape"
      style="
        bottom: 24px;
        left: 30%;
        width: 176px;
        height: 64px;
        border-radius: 999px;
        background: hsl(var(--success));
      "
    />
  </div>
  <GlassAccordion :items="steps" :label="t('gallery.glassDemo.accordion.label')" :labels="stepLabels">
    <template v-for="step in steps" #[step.value]>
      <p class="glass-step">
        <b>{{ step.label }}.</b> {{ t(`gallery.glassDemo.accordion.steps.${step.value}.text`) }}
      </p>
    </template>
  </GlassAccordion>
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L1113), where it builds and runs; the names it uses without defining them come from that page.

## GlassAccordion

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly GlassAccordionItem[]` | required |  |
| `label` | `string` | required | The list's accessible name. |
| `labels` | `{ readonly previous: string; readonly next: string; readonly close: string }` | required | The buttons' accessible names. |
| `modelValue` | `string \| null` | `undefined` | The open item, or null; when the page holds it (v-model). |
| `defaultValue` | `string` | `undefined` | The item open at first. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string \| null` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `<item.value>` |  |  |

## Types

The same file exports them.

### GlassAccordionItem

One item of a GlassAccordion: the pill's label and icon; the card it grows into is the slot named after its value.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `icon?` | `Component` |  |
