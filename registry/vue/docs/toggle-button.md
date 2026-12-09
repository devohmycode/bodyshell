# Toggle button

A button that stays pressed: it holds a label or an icon, and its look shows whether it is on or off. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/toggle-button`, or `npx create-bodyshell add toggle-button` in a project made by create-bodyshell
- **Import:** `import ToggleButton from '@/components/ui/bodyshell/ToggleButton.vue'`

## Example

```vue
<ToggleButton v-model="bold" size="icon" :label="t('gallery.controls.toggles.bold')">
  <Bold :size="16" />
</ToggleButton>
<ToggleButton v-model="italic" size="icon" :label="t('gallery.controls.toggles.italic')">
  <Italic :size="16" />
</ToggleButton>
<ToggleButton v-model="underline" size="icon" :label="t('gallery.controls.toggles.underline')">
  <Underline :size="16" />
</ToggleButton>
<ToggleButton v-model="pinned">
  <Pin :size="15" /> {{ t('gallery.controls.toggles.pin') }}
</ToggleButton>
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L143), where it builds and runs; the names it uses without defining them come from that page.

## ToggleButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` |  | Names the button when it holds an icon alone. |
| `size` | `'sm' \| 'md' \| 'icon'` | `'md'` |  |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `boolean` | required | Whether the button is pressed. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
