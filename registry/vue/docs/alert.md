# Alert

A message set in the page: an icon, a title, a line of text and actions, in four tones (information, success, warning, danger). A warning or an error interrupts a screen reader. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/alert`, or `npx create-bodyshell add alert` in a project made by create-bodyshell
- **Import:** `import AppAlert from '@/components/ui/bodyshell/AppAlert.vue'`

## Example

```vue
<AppAlert title="Update available">
  Version 2.4 installs at the next start.
  <template #actions>
    <AppButton size="sm">Restart</AppButton>
  </template>
</AppAlert>
<AppAlert variant="success" title="Backup complete">
  All 128 files are safe.
</AppAlert>
<AppAlert variant="warning" title="Disk almost full">
  1.2 GB left on this disk.
</AppAlert>
<AppAlert variant="danger" title="Connection lost">
  Changes will be sent when the network is back.
</AppAlert>
```

From [`templates/vue/src/pages/gallery/GalleryDisplay.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryDisplay.vue#L116), where it builds and runs; the names it uses without defining them come from that page.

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
