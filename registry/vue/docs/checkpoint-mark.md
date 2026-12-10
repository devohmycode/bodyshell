# Checkpoint mark

A point of the conversation that can be gone back to: a bookmark, its label and a quiet detail, a line across, and a button that restores the work as it stood there (with `restorable`). After the Checkpoint history of assistant-ui (MIT) and the Checkpoint of AI Elements and AI Elements Vue (Apache 2.0).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/checkpoint-mark`, or `npx create-bodyshell add checkpoint-mark` in a project made by create-bodyshell
- **Import:** `import CheckpointMark from '@/components/ui/bodyshell/CheckpointMark.vue'`
- **Brings along:** `button`

## Example

```vue
<CheckpointMark
  :detail="t('gallery.agents.reasoning.checkpoint')"
  restorable
  :restoring="restoring"
  @restore="restore"
/>
```

From [`templates/vue/src/pages/gallery/GalleryAgentsMore.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgentsMore.vue#L377), where it builds and runs; the names it uses without defining them come from that page.

## CheckpointMark

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` |  | What the point is. |
| `detail` | `string` |  | The quiet rest of the line: an hour, a count of files. |
| `restorable` | `boolean` |  | Shows a button that restores the work as it stood at this point. |
| `restoring` | `boolean` |  | True while the restoring is under way. |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `restore` |  |  |

## Texts

It reads the vue-i18n keys `agents.checkpoint.label`, `agents.checkpoint.restore`, `agents.checkpoint.restoring`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
