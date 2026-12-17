# Run activity

One activity log per run. Use the conversation, branch and run IDs as the key. Calls keep their own IDs, even when two tasks use the same tool at once.

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/run-activity`, or `npx create-bodyshell add run-activity` in a project made by create-bodyshell
- **Import:** `import RunActivity from '@/components/ui/bodyshell/RunActivity.vue'`
- **Brings along:** `agent-activity`, `button`, `tool-call`

## Example

```vue
<template v-for="turn in turns" :key="turn.id">
  <RunActivity
    v-if="turn.stage !== 'thinking' && turn.stoppedAt !== 'thinking'"
    :title="t('gallery.agents.run.title', { number: turn.id + 1 })"
    :duration="turn.stage === 'tool' || turn.stoppedAt === 'tool' ? undefined : seconds(1.4)"
    :status="turn.stage === 'tool' ? 'working' : 'complete'"
    :tasks="tasksFor(turn)"
    @return="backToMessage(turn.id)"
  />
</template>
```

From [`templates/vue/src/pages/gallery/GalleryAgents.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgents.vue#L401), where it builds and runs; the names it uses without defining them come from that page.

## RunActivity

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `title` | `string` | required | A short, distinct run name. |
| `duration` | `string` |  | Elapsed time, not the sum of overlapping calls. |
| `status` | `'working' \| 'complete'` | required |  |
| `tasks` | `readonly RunTask[]` | required |  |

## Events

| Event | Payload | Description |
| --- | --- | --- |
| `return` |  | Restore focus to the message that started this run. |

## Types

The same file exports them.

### RunCall

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `name` | `string` |  |
| `target` | `string` |  |
| `status` | `ToolCallStatus` |  |
| `duration?` | `string` | Formatted in the reader's locale. |
| `result?` | `string` |  |
| `error?` | `string` |  |

### RunTask

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `title` | `string` |  |
| `kind` | `ActivityItem['kind']` |  |
| `parallel?` | `boolean` |  |
| `calls` | `readonly RunCall[]` |  |

## Texts

It reads the vue-i18n keys `agents.runActivity.back`, `agents.runActivity.errorsOnly`, `agents.runActivity.noErrors`, `agents.runActivity.parallel`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
