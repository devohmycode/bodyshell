# Context menu

A menu opened by a right click or a long press on an area: entries with icons, separators, a red tone for those that destroy, entries that can be disabled or checked, and their shortcut keys. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/context-menu`, or `npx create-bodyshell add context-menu` in a project made by create-bodyshell
- **Import:** `import ContextMenu from '@/components/ui/bodyshell/ContextMenu.vue'`
- **Brings along:** `dropdown-menu`

## Example

```vue
<div ref="fileArea" class="overlays__zone">
  <template v-if="files.length">
    <ContextMenu :items="contextItems" :label="selectionLabel" @open="targetSelection()" @select="selectContext">
      <div class="overlays__hint" tabindex="0" aria-haspopup="menu">{{ t('gallery.overlays.menus.zone') }}</div>
    </ContextMenu>
    <div
      class="overlays__files"
      :class="{ 'overlays__files--list': layout === 'list' }"
      role="group"
      :aria-label="t('gallery.overlays.menus.select')"
    >
      <ContextMenu
        v-for="file in files"
        :key="file"
        :items="contextItems"
        :label="selectionLabel"
        @open="targetSelection(file)"
        @select="selectContext"
      >
        <AppButton
          :aria-pressed="selected.includes(file)"
          aria-haspopup="menu"
          :variant="selected.includes(file) ? 'primary' : 'outline'"
          @click="toggleFile(file)"
        >
          <Check v-if="selected.includes(file)" :size="14" aria-hidden="true" />
          {{ extensions ? fileName(file) : fileName(file).split('.')[0] }}
        </AppButton>
      </ContextMenu>
    </div>
    <p class="gallery-note" role="status">{{ selectionLabel }}</p>
  </template>
  <AppButton v-if="files.length < samples.length" data-restore @click="restoreSamples">
    {{ t('gallery.overlays.menus.restore') }}
  </AppButton>
</div>
<ConfirmDialog
  :open="deleteOpen"
  @update:open="onDeleteOpen"
  :title="t('gallery.overlays.menus.deleteTitle')"
  :description="t('gallery.overlays.menus.deleteBody', { names: names(pending) })"
  :confirm-label="t('gallery.overlays.menus.delete')"
  danger
  @confirm="confirmDelete"
/>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L462), where it builds and runs; the names it uses without defining them come from that page.

## ContextMenu

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ContextMenuEntry[]` | required |  |
| `label` | `string` |  |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `open` |  |  |
| `select` | `id: string` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |

## Types

The same file exports them.

### ContextMenuEntry

Add a second level of actions and/or one group of mutually exclusive choices.

| Field | Type | Description |
| --- | --- | --- |
| `children?` | `MenuItem[]` |  |
| `choices?` | `MenuItem[]` |  |
| `choice?` | `string` | ID of the current choice. The parent updates it on select. |
