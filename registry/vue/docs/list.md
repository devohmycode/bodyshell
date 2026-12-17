# List

A list of items to pick from, one at a time or several (with `multiple`): each item has a label, and an icon and a line under it if wished, and the selection is drawn in the accent colour. The arrows, Home and End and the first letters of a label move through it, Space selects, and Enter or a double click opens an item. Past `maxHeight`, the list scrolls. Empty, it says so, as a paragraph: a list box with no option would puzzle a screen reader.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/list`, or `npx create-bodyshell add list` in a project made by create-bodyshell
- **Import:** `import AppList from '@/components/ui/bodyshell/AppList.vue'`

## Example

```vue
<div class="gallery-column">
  <AppList
    v-model="file"
    :items="visibleFiles"
    :label="t('gallery.controls.lists.files')"
    max-height="188px"
    @open="opened = $event.value"
  />
  <div class="gallery-row">
    <AppButton @click="swapped = !swapped">{{ t('gallery.controls.lists.swap') }}</AppButton>
    <AppButton @click="toggleRow">
      {{ hidden ? t('gallery.controls.lists.restoreRow') : t('gallery.controls.lists.hideRow') }}
    </AppButton>
  </div>
  <p class="gallery-note" aria-live="polite">
    {{ opened ? t('gallery.controls.lists.opened', { name: openedName }) : t('gallery.controls.lists.openHint') }}
  </p>
</div>
<div class="gallery-column">
  <AppList v-model="channels" :items="channelItems" :label="t('gallery.controls.lists.channels')" multiple />
  <p class="gallery-note">{{ t('gallery.controls.lists.several') }}</p>
</div>
<div class="gallery-column">
  <AppList :items="[]" :label="t('gallery.controls.lists.recent')" />
</div>
```

From [`templates/vue/src/pages/gallery/GalleryControls.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryControls.vue#L244), where it builds and runs; the names it uses without defining them come from that page.

## AppList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ListItem[]` | required |  |
| `label` | `string` | required | The list's name for assistive technology. |
| `multiple` | `boolean` |  |  |
| `disabled` | `boolean` |  |  |
| `maxHeight` | `string` |  | Any CSS length: the list scrolls past it. |
| `emptyText` | `string` |  |  |
| `modelValue` (`v-model`) | `string \| string[]` |  | The value of the selected item, or the values of the selected items with `multiple`. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `open` | `item: ListItem` | Enter or a double click on an item. |
| `update:modelValue` | `value: string \| string[]` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `item` | `{ item: ListItem; selected: boolean }` |  |

## Types

The same file exports them.

### ListItem

| Field | Type | Description |
| --- | --- | --- |
| `value` | `string` |  |
| `label` | `string` |  |
| `description?` | `string` |  |
| `icon?` | `Component` |  |
| `disabled?` | `boolean` |  |

## Texts

It reads the vue-i18n keys `controls.list.empty`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
