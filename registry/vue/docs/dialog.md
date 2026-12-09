# Dialog

A dialog over the page: a title with a close button, an optional line under it, the content and an optional footer for the buttons. Its width can be set.

- **Module:** `core` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/dialog`, or `npx create-bodyshell add dialog` in a project made by create-bodyshell
- **Import:** `import AppDialog from '@/components/ui/bodyshell/AppDialog.vue'`

## Example

```vue
<AppDialog
  v-model:open="dialogOpen"
  :title="t('gallery.overlays.dialog.title')"
  :description="t('gallery.overlays.dialog.description')"
>
  <TextField v-model="name" :label="t('gallery.overlays.dialog.name')" />
  <template #footer>
    <AppButton variant="ghost" @click="dialogOpen = false">{{ t('gallery.overlays.dialog.cancel') }}</AppButton>
    <AppButton variant="primary" @click="saveDialog">{{ t('gallery.overlays.dialog.save') }}</AppButton>
  </template>
</AppDialog>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L291), where it builds and runs; the names it uses without defining them come from that page.

## AppDialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `description` | `string` |  |  |
| `width` | `string` |  |  |
| `open` (`v-model:open`) | `boolean` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `update:open` | `value: boolean` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
| `footer` |  |  |

## Texts

It reads the vue-i18n keys `common.close`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
