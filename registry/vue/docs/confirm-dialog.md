# Confirm dialog

A dialog that asks before an action that cannot be undone: a title, a line, any content, and a cancel and a confirm button, the confirm in red with `danger`. It wants an answer: a click outside does not close it. After the catalogue of SIGMA-UI (MIT).

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/confirm-dialog`, or `npx create-bodyshell add confirm-dialog` in a project made by create-bodyshell
- **Import:** `import ConfirmDialog from '@/components/ui/bodyshell/ConfirmDialog.vue'`
- **Brings along:** `button`

## Example

```vue
<ConfirmDialog
  v-model:open="confirmOpen"
  title="Delete “Bodyshell”?"
  description="The project and its 128 files will be deleted. This cannot be undone."
  confirm-label="Delete"
  danger
  @confirm="notify('Project deleted', 'danger')"
/>
```

From [`templates/vue/src/pages/gallery/GalleryOverlays.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryOverlays.vue#L276), where it builds and runs; the names it uses without defining them come from that page.

## ConfirmDialog

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required |  |
| `description` | `string` |  |  |
| `confirmLabel` | `string` |  |  |
| `cancelLabel` | `string` |  |  |
| `danger` | `boolean` |  | The action cannot be undone: the confirm button takes the danger colour. |
| `open` (`v-model:open`) | `boolean` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `confirm` |  |  |
| `cancel` |  |  |
| `update:open` | `value: boolean` |  |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `default` |  |  |

## Texts

It reads the vue-i18n keys `common.cancel`, `common.confirm`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
