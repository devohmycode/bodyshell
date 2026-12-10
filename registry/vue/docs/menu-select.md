# Menu select

A button that shows the current choice and opens a short list to pick another, in one list or in groups. The list floats over the page and closes on a pick, a press outside or a scroll; moving over an option previews it. At the keyboard, Enter, Space or the arrows open it on the current choice; the arrows, Home, End and the first letters move; Enter picks; Escape closes it without a change and Tab leaves it.

- **Module:** `core` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/menu-select`, or `npx create-bodyshell add menu-select` in a project made by create-bodyshell
- **Import:** `import MenuSelect from '@/components/ui/bodyshell/MenuSelect.vue'`

## Example

```vue
<div class="setting-row">
  <span class="setting-row__label">{{ t('gallery.controls.choices.dropdown') }}</span>
  <MenuSelect v-model="density" :options="densityOptions" :label="t('gallery.controls.choices.density')" />
</div>
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L169), where it builds and runs; the names it uses without defining them come from that page.

## MenuSelect

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `string` | required |  |
| `options` | `MenuOption<string>[]` |  |  |
| `groups` | `MenuOption<string>[][]` |  |  |
| `label` | `string` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:modelValue` | `value: string` |  |
| `preview` | `value: string` |  |
| `close` |  |  |

## Types

The same file exports them.

### MenuOption

| Field | Type | Description |
| --- | --- | --- |
| `value` | `T` |  |
| `label` | `string` |  |
