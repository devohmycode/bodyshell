# Upload list

The list of files being uploaded, each with its size, where it stands and its actions. A file waits, is being sent (a bar says how far), is sent, failed, was stopped, or is refused, with the reason; it can be stopped, sent again or taken off the list. The files come from a queue of uploads (shared/uploads.ts), which `useUploads` keeps for a component.

- **Module:** `controls` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/upload-list`, or `npx create-bodyshell add upload-list` in a project made by create-bodyshell
- **Import:** `import UploadList from '@/components/ui/bodyshell/UploadList.vue'`
- **Brings along:** `button`, `progress-bar`

## Example

```vue
<UploadList :items="uploadItems" @cancel="uploads.cancel" @retry="uploads.retry" @remove="uploads.remove" />
```

From [`templates/vue/src/pages/gallery/GalleryFields.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryFields.vue#L165), where it builds and runs; the names it uses without defining them come from that page.

## UploadList

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `UploadItem[]` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `cancel` | `id: string` | Stops a file that waits or is being sent. |
| `retry` | `id: string` | Sends again a file that failed or was stopped. |
| `remove` | `id: string` | Takes off the list a file that is no longer waiting or being sent. |

## Texts

It reads the vue-i18n keys `controls.uploads.cancel`, `controls.uploads.canceled`, `controls.uploads.done`, `controls.uploads.failed`, `controls.uploads.failedBecause`, `controls.uploads.list`, `controls.uploads.queued`, `controls.uploads.refusedCount`, `controls.uploads.refusedSize`, `controls.uploads.refusedType`, `controls.uploads.remove`, `controls.uploads.retry`, `controls.uploads.sending`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
