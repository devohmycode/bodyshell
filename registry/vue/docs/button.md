# Button

A button in four looks (primary, outline, ghost, danger) and three sizes, the last for an icon alone. It can be a submit or a reset button.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/button`, or `npx create-bodyshell add button` in a project made by create-bodyshell
- **Import:** `import AppButton from '@/components/ui/bodyshell/AppButton.vue'`

## Example

```vue
<AppButton @click="dialogOpen = true">{{ t('gallery.overlays.dialogs.open') }}</AppButton>
<AppButton variant="danger" @click="confirmOpen = true">
  <Trash2 :size="15" /> {{ t('gallery.overlays.dialogs.deleteProject') }}
</AppButton>
<AppButton @click="sheetOpen = true">{{ t('gallery.overlays.dialogs.openSheet') }}</AppButton>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L214), where it builds and runs; the names it uses without defining them come from that page.

## AppButton

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `'primary' \| 'outline' \| 'ghost' \| 'danger'` | `'outline'` |  |
| `size` | `'sm' \| 'md' \| 'icon'` | `'md'` |  |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
