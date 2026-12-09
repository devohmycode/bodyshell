# Sheet

A panel that slides over the page from the right, the left, the top or the bottom: a title, a close button, a line of description, the content and a footer. It shuts on Escape or a click outside. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/sheet`, or `npx create-bodyshell add sheet` in a project made by create-bodyshell
- **Import:** `import AppSheet from '@/components/ui/bodyshell/AppSheet.vue'`

## Example

```vue
<AppSheet
  v-model:open="sheetOpen"
  :title="t('gallery.overlays.sheet.title')"
  :description="t('gallery.overlays.sheet.description')"
>
  <div class="gallery-stack">
    <div class="setting-row">
      <span class="setting-row__label">{{ t('gallery.overlays.sheet.alerts') }}</span>
      <SwitchControl v-model="alerts" :label="t('gallery.overlays.sheet.alerts')" />
    </div>
    <div class="setting-row">
      <span class="setting-row__label">{{ t('gallery.overlays.sheet.sounds') }}</span>
      <SwitchControl v-model="sounds" :label="t('gallery.overlays.sheet.sounds')" />
    </div>
  </div>
  <template #footer>
    <AppButton variant="primary" @click="sheetOpen = false">{{ t('gallery.overlays.sheet.done') }}</AppButton>
  </template>
</AppSheet>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L352), where it builds and runs; the names it uses without defining them come from that page.

## AppSheet

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `description` | `string` |  |  |
| `side` | `'right' \| 'left' \| 'top' \| 'bottom'` | `'right'` | The edge of the window the panel slides from. |
| `size` | `string` | `'380px'` | Any CSS length: the width of a side panel, the height of a top or bottom one. |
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
