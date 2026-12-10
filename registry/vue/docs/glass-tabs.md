# Glass tabs

A segmented control whose selection travels as a glass lens: at rest the lens is a flat highlight under the chosen option, it clears while it travels or is held and frosts back over where it lands. Drag it across, click an option or use the arrow keys. Values from the liquid-glass kit (glass-tabs, glass-lens).

- **Module:** `glass` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/glass-tabs`, or `npx create-bodyshell add glass-tabs` in a project made by create-bodyshell
- **Import:** `import GlassTabs from '@/components/ui/bodyshell/GlassTabs.vue'`
- **Brings along:** `glass-stage`

## Example

```vue
<GlassTabs
  :model-value="range"
  :options="ranges"
  :label="t('gallery.glassDemo.tabs.label')"
  @update:model-value="chooseRange"
/>
```

From [`templates/vue/src/pages/gallery/GalleryGlassDemos.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryGlassDemos.vue#L617), where it builds and runs; the names it uses without defining them come from that page.

## GlassTabs

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `readonly GlassTabsOption[]` | required |  |
| `modelValue` | `string` | `undefined` | The chosen option's value, when the page holds it (v-model). |
| `defaultValue` | `string` | `undefined` | The option chosen at first, when the control holds it. |
| `label` | `string` | required | What the control is called for a screen reader. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |
