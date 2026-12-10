# Glass select

A select of liquid glass on a GlassStage: its list swells out of its button as one body of glass, held by a neck that stretches and snaps; closing plays the same motion backwards. From the keys it opens and closes at once: arrows, Home, End, a letter, Enter or Space to choose, Escape to close. Values from the liquid-glass kit (glass-select.tsx and glass-popup.tsx).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-select`, or `npx create-bodyshell add glass-select` in a project made by create-bodyshell
- **Import:** `import GlassSelect from '@/components/ui/bodyshell/GlassSelect.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--roomy glass-demo--top">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="bottom: 32px; left: 10%; width: 96px; height: 96px; border-radius: 50%; background: hsl(var(--icon))"
    />
    <div
      class="glass-shape"
      style="
        top: 40%;
        right: 8%;
        width: 144px;
        height: 64px;
        border-radius: 16px;
        background: hsl(var(--accent));
        rotate: 12deg;
      "
    />
  </div>
  <GlassSelect
    :label="t('gallery.glassDemo.select.label')"
    :placeholder="t('gallery.glassDemo.select.placeholder')"
    :options="speeds"
  />
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L915), where it builds and runs; the names it uses without defining them come from that page.

## GlassSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required | The select's name, shown above it. |
| `placeholder` | `string` | `undefined` | What the button says while nothing is chosen. |
| `options` | `readonly GlassSelectOption[]` | required |  |
| `modelValue` | `string` | `undefined` | The value chosen, when the page holds it (v-model). |
| `defaultValue` | `string` | `undefined` | The value chosen at first, when the select holds it. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |

## Types

The same file exports them.

### GlassSelectOption

One choice of a GlassSelect.

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `disabled?` | `boolean` |  |
