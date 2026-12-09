# Alert

A message set in the page: an icon, a title, a line of text and actions, in four tones (information, success, warning, danger). A warning or an error interrupts a screen reader. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/alert`, or `npx create-bodyshell add alert` in a project made by create-bodyshell
- **Import:** `import AppAlert from '@/components/ui/bodyshell/AppAlert.vue'`

## Example

```vue
<AppAlert :title="t('gallery.display.alerts.update.title')">
  {{ t('gallery.display.alerts.update.text') }}
  <template #actions>
    <AppButton size="sm">{{ t('gallery.display.alerts.restart') }}</AppButton>
  </template>
</AppAlert>
<AppAlert variant="success" :title="t('gallery.display.alerts.backup.title')">
  {{ t('gallery.display.alerts.backup.text') }}
</AppAlert>
<AppAlert variant="warning" :title="t('gallery.display.alerts.disk.title')">
  {{ t('gallery.display.alerts.disk.text') }}
</AppAlert>
<AppAlert variant="danger" :title="t('gallery.display.alerts.offline.title')">
  {{ t('gallery.display.alerts.offline.text') }}
</AppAlert>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L147), where it builds and runs; the names it uses without defining them come from that page.

## AppAlert

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` |  |  |
| `variant` | `'info' \| 'success' \| 'warning' \| 'danger'` | `'info'` |  |
| `icon` | `Component` |  | Replaces the icon of the variant. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |
| `actions` |  |  |
