# Checkbox control

A checkbox with its label: a box that shows a check once ticked, a dash when mixed (some of what it stands for is ticked), and a label that ticks it too. A mixed box becomes ticked when clicked.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/checkbox-control`, or `npx create-bodyshell add checkbox-control` in a project made by create-bodyshell
- **Import:** `import CheckboxControl from '@/components/ui/bodyshell/CheckboxControl.vue'`

## Example

```vue
<div class="setting-row">
  <span class="setting-row__label">{{ t('gallery.controls.choices.checkbox') }}</span>
  <CheckboxControl v-model="remember" :label="t('gallery.controls.choices.remember')" />
</div>
<div class="setting-row">
  <span class="setting-row__label">{{ t('gallery.controls.choices.mixed') }}</span>
  <div class="controls__formats">
    <CheckboxControl v-model="allFormats" :label="t('gallery.controls.choices.allFormats')" />
    <CheckboxControl
      v-for="format in formats"
      :key="format.id"
      v-model="format.on"
      class="controls__format"
      :label="format.label"
    />
  </div>
</div>
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L191), where it builds and runs; the names it uses without defining them come from that page.

## CheckboxControl

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | required |  |
| `disabled` | `boolean` |  |  |
| `modelValue` (`v-model`) | `boolean \| 'indeterminate'` | required | Ticked, not ticked, or `'indeterminate'` for mixed. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: boolean \| 'indeterminate'` |  |
