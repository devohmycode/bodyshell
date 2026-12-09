# Glass checkbox

A checkbox under a cap of clear glass: the cap swells while pressed and lights where it was pressed, and the check draws itself in from its short arm to its tip. Space toggles it, square or round. Sizes and optics are the liquid-glass kit's (controls/glass: physics.ts, Checkbox.tsx).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-checkbox`, or `npx create-bodyshell add glass-checkbox` in a project made by create-bodyshell
- **Import:** `import GlassCheckbox from '@/components/ui/bodyshell/GlassCheckbox.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassStage class="glass-demo glass-demo--column">
  <div class="glass-backdrop" aria-hidden="true">
    <div
      class="glass-shape"
      style="top: 24px; right: 14%; width: 96px; height: 48px; border-radius: 999px; background: hsl(var(--icon))"
    />
  </div>
  <GlassCheckbox
    class="glass-demo__control"
    default-checked
    :label="t('gallery.glassDemo.checkboxes.remember')"
  />
  <GlassCheckbox class="glass-demo__control" shape="circle" :label="t('gallery.glassDemo.checkboxes.circle')" />
  <GlassCheckbox
    class="glass-demo__control"
    default-checked
    color="hsl(var(--icon))"
    :label="t('gallery.glassDemo.checkboxes.copy')"
  />
</GlassStage>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L669), where it builds and runs; the names it uses without defining them come from that page.

## GlassCheckbox

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `boolean` | `undefined` | Whether it is checked, when the page holds it (v-model). |
| `defaultChecked` | `boolean` | `false` | Whether it is checked at first, when the checkbox holds it. |
| `color` | `string` | `'hsl(var(--accent))'` | The box's colour when checked: a theme token by default (`hsl(var(--accent))`). |
| `shape` | `'square' \| 'circle'` | `'square'` |  |
| `label` | `string` | `undefined` | What it is for, shown beside it. |
| `id` | `string` | `undefined` |  |
| `disabled` | `boolean` | `false` |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` |  |
