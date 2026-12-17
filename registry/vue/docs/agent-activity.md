# Agent activity

What an agent did on the way to its answer, as one quiet log: thoughts, searches, files read, tools called, edits. It stays open while the work goes on, then folds to one line that gives the time it took. After the Agent Activity of beUI (MIT).

- **Module:** `agents` of the Vue template
- **Install:** `npx shadcn-vue@latest add @bodyshell/agent-activity`, or `npx create-bodyshell add agent-activity` in a project made by create-bodyshell
- **Import:** `import AgentActivity from '@/components/ui/bodyshell/AgentActivity.vue'`

## Example

```vue
<AgentActivity :items="steps.slice(0, shownSteps)" :status="working ? 'working' : 'complete'" :duration="5" />
```

From [`templates/vue/src/pages/gallery/GalleryAgents.vue`](https://github.com/devohmycode/bodyshell/blob/main/templates/vue/src/pages/gallery/GalleryAgents.vue#L456), where it builds and runs; the names it uses without defining them come from that page.

## AgentActivity

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `ActivityItem[]` | required |  |
| `status` | `'working' \| 'complete'` | `'working'` |  |
| `duration` | `number` |  | The seconds the work took, once it is over. |
| `collapseOnComplete` | `boolean` | `true` | Folds the log when the work ends. |
| `maxHeight` | `string` | `'208px'` | Any CSS length from which the log scrolls. |

## Slots

| Slot | Props | Description |
| --- | --- | --- |
| `title` |  |  |
| `toolbar` |  |  |
| `detail` | `item` |  |

## Types

The same file exports them.

### ActivityItem

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` |  |
| `kind` | `'thought' \| 'search' \| 'read' \| 'tool' \| 'edit'` | What kind of step it is; it picks the sign. |
| `text` | `string` |  |
| `detail?` | `string` | The quiet rest of the line: a file, a count. |

## Texts

It reads the vue-i18n keys `agents.thought.done`, `agents.thought.doneFor`, `agents.thought.working`. The registry publishes them under `bodyshell.`, in English and French, in `components/ui/bodyshell/shared/messages.ts`.
